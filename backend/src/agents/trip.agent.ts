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
const toolDeclarations = [...mapsToolDeclarations, ...tripToolDeclarations];

export async function planTrip(
  message: string,
  userId = process.env.DEMO_USER_ID || "",
  signal?: AbortSignal
): Promise<PlanResponse> {
  const verifiedLocations = new Map<string, Location | NearbyPlace>();
  const executedTools = new Map<string, unknown>();

  // Retrieve persistent user preferences
  const activePreferences = userId ? await getUserMemory(userId) : [];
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

  // Execute the planning loop
  for (let i = 0; i < maximumIterations; i++) {
    signal?.throwIfAborted();

    console.log("Iteration:", i + 1);

    const response = await generateToolResponse(
      contents,
      toolDeclarations,
      TRIP_SYSTEM_PROMPT,
      signal
    );

    const functionCalls = response.functionCalls;

    // Generate the final structured plan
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

      const aiPlan = await generateStructuredResponse(
        structuredContents,
        TRIP_SYSTEM_PROMPT,
        signal
      );

      signal?.throwIfAborted();

      if (!isValidAIPlan(aiPlan)) {
        throw new Error("Invalid structured AI response");
      }

      const result = await buildTripPlan(aiPlan, verifiedLocations);

      signal?.throwIfAborted();

      return {
        ...result,
        activePreferences
      };
    }

    const modelContent = response.candidates?.[0]?.content;

    if (!modelContent) {
      throw new Error("AI returned invalid content");
    }

    contents.push(modelContent);

    const toolResults: Part[] = [];

    // Execute requested tools
    for (const call of functionCalls) {
      signal?.throwIfAborted();

      if (!call.name) {
        throw new Error("Invalid tool name");
      }

      console.log("Executing tool:", call.name);

      const toolKey = JSON.stringify({
        name: call.name,
        args: call.args || {}
      });

      let result;

      try {
        if (executedTools.has(toolKey)) {
          result = {
            success: true,
            data: executedTools.get(toolKey),
            repeated: true
          };
        } else {
          const data = await executeMapTool(call.name, call.args || {});

          signal?.throwIfAborted();

          // Store verified locations
          if (
            (call.name === "geocode_place" ||
              call.name === "search_nearby_places") &&
            Array.isArray(data)
          ) {
            for (const location of data) {
              verifiedLocations.set(location.placeId, location);
            }
          }

          // Exclude large route geometry
          const toolData =
            call.name === "compute_route" &&
            "distanceMeters" in data &&
            "durationSeconds" in data
              ? {
                  distanceMeters: data.distanceMeters,
                  durationSeconds: data.durationSeconds
                }
              : data;

          executedTools.set(toolKey, toolData);

          result = {
            success: true,
            data: toolData
          };
        }
      } catch {
        signal?.throwIfAborted();

        console.error("Tool execution failed:", call.name);

        result = {
          success: false,
          error: "Tool execution failed. Try another approach."
        };
      }

      toolResults.push({
        functionResponse: {
          id: call.id,
          name: call.name,
          response: result
        }
      });
    }

    contents.push({
      role: "user",
      parts: toolResults
    });
  }

  throw new Error("Maximum AI iterations reached");
}