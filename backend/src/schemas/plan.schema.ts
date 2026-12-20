import { Type } from "@google/genai";
import { PLACE_CATEGORIES } from "../constants/maps.constants.ts";

export const planResponseSchema = {
  type: Type.OBJECT,
  properties: {
    status: {
      type: Type.STRING,
      enum: [
        "success",
        "clarification_required",
        "confirmation_required",
        "error"
      ]
    },
    message: {
      type: Type.STRING,
      description: "A clear message explaining the planning result."
    },
    title: {
      type: Type.STRING,
      description: "Trip title. Use an empty string if no trip is available."
    },
    originPlaceId: {
      type: Type.STRING,
      description: "Verified origin place ID from tool results. Use an empty string if unavailable."
    },
    destinationPlaceId: {
      type: Type.STRING,
      description: "Verified destination place ID from tool results. Use an empty string if unavailable."
    },
    stops: {
      type: Type.ARRAY,
      description: "Selected intermediate stops. Return an empty array if there are no stops.",
      items: {
        type: Type.OBJECT,
        properties: {
          placeId: {
            type: Type.STRING,
            description: "Verified place ID from tool results."
          },
          category: {
            type: Type.STRING,
            enum: [...PLACE_CATEGORIES]
          }
        },
        required: ["placeId", "category"]
      }
    }
  },
  required: [
    "status",
    "message",
    "title",
    "originPlaceId",
    "destinationPlaceId",
    "stops"
  ]
};