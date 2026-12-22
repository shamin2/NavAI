
import "dotenv/config";
import { GoogleGenAI } from "@google/genai";
import type { Content, FunctionDeclaration } from "@google/genai";
import { planResponseSchema } from "../schemas/plan.schema.ts";

let ai: GoogleGenAI | undefined;

// Initialize Gemini only when needed
function getAIClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;

  if (!apiKey || !model) {
    throw new Error("Gemini configuration is missing");
  }

  if (!ai) {
    ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        timeout: 10000
      }
    });
  }

  return { ai, model };
}

// Generate a simple AI response
export async function generateResponse(prompt: string) {
  const { ai, model } = getAIClient();

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      temperature: 0.2,
      maxOutputTokens: 1024
    }
  });

  if (!response.text) {
    throw new Error("Gemini returned an empty response");
  }

  return response.text;
}

// Generate AI tool calls
export async function generateToolResponse(
  contents: Content[],
  tools: FunctionDeclaration[],
  systemInstruction: string,
  signal?: AbortSignal
) {
  const { ai, model } = getAIClient();

  return ai.models.generateContent({
    model,
    contents,
    config: {
      systemInstruction,
      temperature: 0.2,
      abortSignal: signal,
      tools: [{ functionDeclarations: tools }]
    }
  });
}

// Generate structured JSON
export async function generateStructuredResponse(
  contents: Content[],
  systemInstruction: string,
  signal?: AbortSignal
) {
  const { ai, model } = getAIClient();

  const response = await ai.models.generateContent({
    model,
    contents,
    config: {
      systemInstruction,
      temperature: 0.1,
      abortSignal: signal,
      responseMimeType: "application/json",
      responseSchema: planResponseSchema
    }
  });

  if (!response.text) {
    throw new Error("Gemini returned an empty structured response");
  }

  return JSON.parse(response.text) as unknown;
}
