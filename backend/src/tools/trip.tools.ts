import { Type } from "@google/genai";
import type { FunctionDeclaration } from "@google/genai";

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