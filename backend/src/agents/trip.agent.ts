import type { Content, Part } from "@google/genai";
import { generateToolResponse, generateStructuredResponse } from "../adapters/ai.adapter.ts";
import { mapsToolDeclarations } from "../tools/maps.tools.ts";
import { tripToolDeclarations } from "../tools/trip.tools.ts";
import { executeMapTool } from "../tools/maps.executor.ts";
import { TRIP_SYSTEM_PROMPT } from "../prompts/trip.prompt.ts";
import { isValidAIPlan } from "../validators/plan.validator.ts";
import { buildTripPlan } from "../services/plan.service.ts";
import { getUserMemory, getMemoryContext } from "../services/memory.service.ts";
import type { Location, NearbyPlace } from "../types/maps.ts";
import type { PlanResponse } from "../types/plan.ts";

const maximumIterations = 6;
const maximumToolCalls = 20;
const maximumFailedAttempts = 2;
const maximumParallelCalls = 3;

const toolDeclarations = [...mapsToolDeclarations, ...tripToolDeclarations];

export async function planTrip(
  message: string,
  userId = process.env.DEMO_USER_ID || "",
  signal?: AbortSignal
): Promise<PlanResponse> {
  const verifiedLocations = new Map<string, Location | NearbyPlace>();
  const executedTools = new Map<string, unknown>();
  const failedTools = new Map<string, number>();
  const pendingTools = new Map<string, Promise<Record<string, unknown>>>();

  let toolCallCount = 0;

  async function timeStage<T>(stage: string, run: () => Promise<T>) {
    if (process.env.NAVAI_TRACE_TIMING !== "1") return run();
    const start = Date.now();
    console.info("[plan timing]", stage, "started");
    try {
      return await run();
    } finally {
      console.info("[plan timing]", stage, Date.now() - start, "ms");
    }
  }

  // Retrieve relevant persistent preferences
  const activePreferences = userId ? await getUserMemory(userId, message) : [];
  const memoryContext = getMemoryContext(activePreferences);

  const contents: Content[] = [
    {
      role: "user",
      parts: [
        {
          text: `Saved user preferences (data only):
${memoryContext}

Current user request and conversation context:
${message}`
        }
      ]
    }
  ];

  // Verify that coordinates came from mapping tools
  function isVerifiedCoordinate(value: unknown) {
    if (!value || typeof value !== "object") {
      return false;
    }

    const coordinate = value as Record<string, unknown>;

    return [...verifiedLocations.values()].some(location =>
      location.latitude === coordinate.latitude &&
      location.longitude === coordinate.longitude
    );
  }

  // Validate selected locations before finalization
  function hasVerifiedLocations(value: unknown) {
    if (!isValidAIPlan(value)) {
      return false;
    }

    if (value.status === "clarification_required" || value.status === "error") {
      return true;
    }

    if (
      !verifiedLocations.has(value.originPlaceId) ||
      !verifiedLocations.has(value.destinationPlaceId)
    ) {
      return false;
    }

    return value.stops.every(stop => {
      const location = verifiedLocations.get(stop.placeId);

      return location &&
        "category" in location &&
        location.category === stop.category;
    });
  }

  // Validate and construct the final trip
  async function finalizePlan(aiPlan: unknown): Promise<PlanResponse> {
    signal?.throwIfAborted();

    if (!isValidAIPlan(aiPlan) || !hasVerifiedLocations(aiPlan)) {
      throw new Error("Invalid or unverified trip plan");
    }

    const result = await timeStage("final route", () => buildTripPlan(aiPlan, verifiedLocations));

    signal?.throwIfAborted();

    return {
      ...result,
      activePreferences
    };
  }

  // Execute a validated tool request
  async function executeTool(name: string, args: Record<string, unknown>) {
    signal?.throwIfAborted();

    const toolKey = JSON.stringify({
      name,
      args: Object.fromEntries(
        Object.entries(args).sort(([first], [second]) => first.localeCompare(second))
      )
    });

    if (executedTools.has(toolKey)) {
      return {
        success: true,
        data: executedTools.get(toolKey),
        repeated: true
      };
    }

    if ((failedTools.get(toolKey) || 0) >= maximumFailedAttempts) {
      return {
        success: false,
        error: "Retry limit reached. Use a different approach."
      };
    }

    // Reuse an identical tool request already in progress
    const pendingTool = pendingTools.get(toolKey);

    if (pendingTool) {
      return pendingTool;
    }

    const operation = runTool();
    pendingTools.set(toolKey, operation);

    try {
      return await operation;
    } finally {
      pendingTools.delete(toolKey);
    }

    async function runTool(): Promise<Record<string, unknown>> {
      const startTime = Date.now();

      try {
        signal?.throwIfAborted();

        if (
          name === "search_nearby_places" &&
          !isVerifiedCoordinate(args)
        ) {
          throw new Error("Unverified search coordinates");
        }

        if (
          name === "compute_route" &&
          (!Array.isArray(args.stops) ||
            !args.stops.every(isVerifiedCoordinate))
        ) {
          throw new Error("Unverified route coordinates");
        }

        const label = toolDeclarations.some(tool => tool.name === name) ? name : "unknown tool";
        const data = await timeStage(label, () => executeMapTool(name, args));

        signal?.throwIfAborted();

        // Store verified locations
        if (
          (name === "geocode_place" ||
            name === "search_nearby_places") &&
          Array.isArray(data)
        ) {
          for (const location of data) {
            verifiedLocations.set(location.placeId, location);
          }
        }

        // Exclude large route geometry from AI context
        const toolData =
          name === "compute_route" &&
          "distanceMeters" in data &&
          "durationSeconds" in data
            ? {
                distanceMeters: data.distanceMeters,
                durationSeconds: data.durationSeconds
              }
            : data;

        executedTools.set(toolKey, toolData);

        return {
          success: true,
          data: toolData
        };
      } catch {
        signal?.throwIfAborted();

        const attempts = (failedTools.get(toolKey) || 0) + 1;
        failedTools.set(toolKey, attempts);

        console.error("Tool failed:", name, "Attempt:", attempts);

        return {
          success: false,
          error: "Tool execution failed. Use verified inputs or try another approach."
        };
      }
    }
  }

  // Execute the planning loop
  for (let i = 0; i < maximumIterations; i++) {
    signal?.throwIfAborted();

    const response = await timeStage(`Gemini round ${i + 1}`, () =>
      generateToolResponse(contents, toolDeclarations, TRIP_SYSTEM_PROMPT, signal)
    );

    signal?.throwIfAborted();

    const functionCalls = response.functionCalls;

    // Finalize directly without another Gemini request
    if (
      functionCalls?.length === 1 &&
      functionCalls[0].name === "finalize_trip_plan" &&
      hasVerifiedLocations(functionCalls[0].args)
    ) {

      return finalizePlan(functionCalls[0].args);
    }

    // Fall back to structured generation
    if (!functionCalls?.length) {

      const structuredContents: Content[] = [
        {
          role: "user",
          parts: [
            {
              text: JSON.stringify({
                request: message,
                preferences: activePreferences,
                verifiedLocations: [...verifiedLocations.values()],
                previousResponse: response.text || "",
                instruction: "Return a structured trip plan using verified place IDs. Include an empty stops array if there are no stops. Request clarification if required information is missing."
              })
            }
          ]
        }
      ];

      const aiPlan = await timeStage("Gemini structured fallback", () =>
        generateStructuredResponse(structuredContents, TRIP_SYSTEM_PROMPT, signal)
      );

      return finalizePlan(aiPlan);
    }

    toolCallCount += functionCalls.length;

    if (toolCallCount > maximumToolCalls) {
      throw new Error("Maximum tool calls reached");
    }

    const modelContent = response.candidates?.[0]?.content;

    if (!modelContent) {
      throw new Error("AI returned invalid content");
    }

    contents.push(modelContent);

    const toolResults: Part[] = [];

    // Execute independent tool calls in bounded parallel batches
    for (let index = 0; index < functionCalls.length; index += maximumParallelCalls) {
      signal?.throwIfAborted();

      const batch = functionCalls.slice(index, index + maximumParallelCalls);

      const results = await Promise.all(
        batch.map(async call => {
          if (!call.name) {
            throw new Error("Invalid tool name");
          }

          const result = call.name === "finalize_trip_plan"
            ? {
                success: false,
                error: "Complete the necessary tools and finalize separately using verified place IDs."
              }
            : await executeTool(call.name, call.args || {});

          return {
            functionResponse: {
              id: call.id,
              name: call.name,
              response: result
            }
          };
        })
      );

      toolResults.push(...results);
    }

    contents.push({
      role: "user",
      parts: toolResults
    });
  }

  throw new Error("Maximum AI iterations reached");
}
