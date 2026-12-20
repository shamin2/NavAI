import { Type } from "@google/genai";
import type { FunctionDeclaration } from "@google/genai";
import { PLACE_CATEGORIES } from "../constants/maps.constants.ts";

export const mapsToolDeclarations: FunctionDeclaration[] = [
  {
    name: "geocode_place",
    description: "Find the geographical coordinates of a location or address.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: {
          type: Type.STRING,
          description: "The location name or address to search for"
        }
      },
      required: ["query"]
    }
  },
  {
    name: "search_nearby_places",
    description: "Find places near a geographical location.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        latitude: {
          type: Type.NUMBER
        },
        longitude: {
          type: Type.NUMBER
        },
        category: {
          type: Type.STRING,
          enum: [...PLACE_CATEGORIES]
        },
        radius: {
          type: Type.NUMBER,
          description: "Search radius in meters, between 1 and 5000"
        }
      },
      required: ["latitude", "longitude", "category", "radius"]
    }
  },
  {
    name: "compute_route",
    description: "Calculate a driving route through two or more locations.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        stops: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              latitude: {
                type: Type.NUMBER
              },
              longitude: {
                type: Type.NUMBER
              }
            },
            required: ["latitude", "longitude"]
          }
        }
      },
      required: ["stops"]
    }
  },

  {
   name: "estimate_stop_duration",
   description: "Estimate how many minutes a user may spend at a stop.",
   parameters: {
     type: Type.OBJECT,
     properties: {
       category: {
         type: Type.STRING,
         enum: [...PLACE_CATEGORIES],
         description: "Category of the stop"
       }
     },
     required: ["category"]
   }
 }
];