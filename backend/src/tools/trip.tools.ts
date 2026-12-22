
import { Type } from "@google/genai";
import type { FunctionDeclaration } from "@google/genai";
import { planResponseSchema } from "../schemas/plan.schema.ts";

export const tripToolDeclarations: FunctionDeclaration[] = [
  {
    name: "save_trip",
    description: "Request user confirmation before saving a planned trip.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: {
          type: Type.STRING,
          description: "Title of the planned trip"
        }
      },
      required: ["title"]
    }
  },
  {
    name: "finalize_trip_plan",
    description: "Return the final structured planning result using verified place IDs. Call this when the trip is ready, clarification is required, or planning cannot be completed.",
    parameters: planResponseSchema
  }
];

// Request confirmation without modifying the database
export function requestTripConfirmation(title: string) {
  return {
    status: "confirmation_required",
    title,
    saved: false,
    message: "The user must confirm before saving this trip."
  };
}
