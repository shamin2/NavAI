
import axios from "axios";
import { Cache } from "../utils/cache.ts";
import { waitForNominatim } from "../utils/rateLimiter.ts";
import type { Location, NearbyPlace, PlaceCategory, Coordinate, Route } from "../types/maps.ts";

const nominatimUrl = process.env.NOMINATIM_URL || "https://nominatim.openstreetmap.org";
const geoapifyUrl = process.env.GEOAPIFY_URL || "https://api.geoapify.com/v2";
const geoapifyApiKey = process.env.GEOAPIFY_API_KEY;
const osrmUrl = process.env.OSRM_URL || "https://router.project-osrm.org";

const geocodeCache = new Cache<Location[]>(60 * 60 * 1000);
const nearbyCache = new Cache<NearbyPlace[]>(5 * 60 * 1000);
const routeCache = new Cache<Route>(5 * 60 * 1000);

const geoapifyCategories: Record<PlaceCategory, string> = {
  fuel: "service.vehicle.fuel",
  cafe: "catering.cafe",
  restaurant: "catering.restaurant",
  pharmacy: "healthcare.pharmacy",
  charging_station: "service.vehicle.charging_station"
};

interface NominatimPlace {
  place_id: number;
  name: string;
  display_name: string;
  lat: string;
  lon: string;
}

interface NominatimReverseResponse {
  address?: {
    neighbourhood?: string;
    suburb?: string;
    city?: string;
    town?: string;
    village?: string;
    state?: string;
  };
}

interface GeoapifyPlace {
  properties: {
    place_id: string;
    name?: string;
    formatted: string;
    lat: number;
    lon: number;
  };
}

interface GeoapifyResponse {
  features: GeoapifyPlace[];
}

interface OSRMResponse {
  code: string;
  routes: {
    distance: number;
    duration: number;
    geometry: {
      coordinates: [number, number][];
    };
  }[];
}

// Validate coordinates returned by external providers
function isValidCoordinate(latitude: number, longitude: number) {
  return Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180;
}

// Log provider failures without exposing request URLs or API keys
function logProviderError(provider: string, error: unknown) {
  if (axios.isAxiosError(error)) {
    console.error(`${provider} request failed:`, {
      status: error.response?.status,
      code: error.code
    });
  } else {
    console.error(`${provider} returned an invalid response`);
  }
}

// Search for a location
export async function geocodePlace(query: string) {
  const cacheKey = query.trim().toLowerCase();
  const cachedLocations = geocodeCache.get(cacheKey);

  if (cachedLocations !== undefined) {
    return cachedLocations;
  }

  try {
    await waitForNominatim();

    const response = await axios.get<NominatimPlace[]>(`${nominatimUrl}/search`, {
      params: {
        q: query,
        format: "jsonv2",
        limit: 5
      },
      headers: {
        "User-Agent": "NavAI-TechnicalAssessment/1.0"
      },
      timeout: 5000
    });

    if (!Array.isArray(response.data)) {
      throw new Error("Invalid geocoding response");
    }

    const locations: Location[] = [];

    for (const place of response.data) {
      if (
        !place ||
        !Number.isFinite(place.place_id) ||
        typeof place.display_name !== "string" ||
        !place.display_name.trim() ||
        typeof place.lat !== "string" ||
        typeof place.lon !== "string" ||
        !place.lat.trim() ||
        !place.lon.trim()
      ) {
        continue;
      }

      const latitude = Number(place.lat);
      const longitude = Number(place.lon);

      if (!isValidCoordinate(latitude, longitude)) {
        continue;
      }

      locations.push({
        placeId: String(place.place_id),
        name: typeof place.name === "string" && place.name.trim()
          ? place.name
          : place.display_name,
        address: place.display_name,
        latitude,
        longitude
      });
    }

    geocodeCache.set(cacheKey, locations);

    return locations;
  } catch (error) {
    logProviderError("Nominatim", error);
    throw new Error("Geocoding provider is unavailable");
  }
}

// Resolve current location to a general area
export async function reverseGeocode(latitude: number, longitude: number) {
  if (!isValidCoordinate(latitude, longitude)) {
    return "Current location";
  }

  try {
    await waitForNominatim();

    const response = await axios.get<NominatimReverseResponse>(
      `${nominatimUrl}/reverse`,
      {
        params: {
          lat: latitude,
          lon: longitude,
          format: "jsonv2",
          zoom: 14,
          addressdetails: 1
        },
        headers: {
          "User-Agent": "NavAI-TechnicalAssessment/1.0"
        },
        timeout: 3000
      }
    );

    const address = response.data?.address;

    if (!address) {
      return "Current location";
    }

    const parts = [
      address.neighbourhood || address.suburb,
      address.city || address.town || address.village,
      address.state
    ].filter((part): part is string =>
      typeof part === "string" && part.trim().length > 0
    );

    return [...new Set(parts)].join(", ") || "Current location";
  } catch (error) {
    logProviderError("Reverse geocoding", error);
    return "Current location";
  }
}

// Search for nearby places
export async function searchNearbyPlaces(latitude: number, longitude: number, category: PlaceCategory, radius: number) {
  const cacheKey = `${latitude},${longitude},${category},${radius}`;
  const cachedPlaces = nearbyCache.get(cacheKey);

  if (cachedPlaces !== undefined) {
    console.log("Nearby places cache hit:", category);
    return cachedPlaces;
  }

  if (!geoapifyApiKey) {
    throw new Error("Geoapify configuration is missing");
  }

  const startTime = Date.now();

  try {
    const response = await axios.get<GeoapifyResponse>(`${geoapifyUrl}/places`, {
      params: {
        categories: geoapifyCategories[category],
        filter: `circle:${longitude},${latitude},${radius}`,
        bias: `proximity:${longitude},${latitude}`,
        limit: 10,
        apiKey: geoapifyApiKey
      },
      timeout: 5000
    });

    if (!Array.isArray(response.data?.features)) {
      throw new Error("Invalid Geoapify response");
    }

    const places: NearbyPlace[] = [];
    const seenPlaceIds = new Set<string>();

    for (const feature of response.data.features) {
      const place = feature?.properties;

      if (
        !place ||
        typeof place.place_id !== "string" ||
        !place.place_id.trim() ||
        !isValidCoordinate(place.lat, place.lon) ||
        seenPlaceIds.has(place.place_id)
      ) {
        continue;
      }

      seenPlaceIds.add(place.place_id);

      places.push({
        placeId: place.place_id,
        name: typeof place.name === "string" && place.name.trim()
          ? place.name
          : "Unnamed place",
        address: typeof place.formatted === "string" && place.formatted.trim()
          ? place.formatted
          : "Address unavailable",
        latitude: place.lat,
        longitude: place.lon,
        category
      });
    }

    nearbyCache.set(cacheKey, places);

    console.log("Nearby places found:", places.length);
    console.log("Nearby search time:", Date.now() - startTime, "ms");

    return places;
  } catch (error) {
    logProviderError("Geoapify", error);
    throw new Error("Nearby place provider is unavailable");
  }
}

// Calculate driving route
export async function computeRoute(stops: Coordinate[]) {
  if (
    stops.length < 2 ||
    stops.length > 10 ||
    !stops.every(stop => isValidCoordinate(stop.latitude, stop.longitude))
  ) {
    throw new Error("Invalid route coordinates");
  }

  const coordinates = stops.map(stop => `${stop.longitude},${stop.latitude}`).join(";");
  const cachedRoute = routeCache.get(coordinates);

  if (cachedRoute !== undefined) {
    return cachedRoute;
  }

  try {
    const response = await axios.get<OSRMResponse>(`${osrmUrl}/route/v1/driving/${coordinates}`, {
      params: {
        overview: "full",
        geometries: "geojson",
        alternatives: false
      },
      timeout: 8000
    });

    const result = response.data?.routes?.[0];

    if (
      response.data?.code !== "Ok" ||
      !result ||
      !Number.isFinite(result.distance) ||
      result.distance < 0 ||
      !Number.isFinite(result.duration) ||
      result.duration < 0 ||
      !Array.isArray(result.geometry?.coordinates) ||
      result.geometry.coordinates.length < 2
    ) {
      throw new Error("Invalid route response");
    }

    const geometry: Coordinate[] = result.geometry.coordinates.map(point => {
      if (
        !Array.isArray(point) ||
        !isValidCoordinate(point[1], point[0])
      ) {
        throw new Error("Invalid route geometry");
      }

      return {
        latitude: point[1],
        longitude: point[0]
      };
    });

    const route: Route = {
      distanceMeters: Math.round(result.distance),
      durationSeconds: Math.round(result.duration),
      geometry
    };

    routeCache.set(coordinates, route);

    return route;
  } catch (error) {
    logProviderError("OSRM", error);
    throw new Error("Routing provider is unavailable");
  }
}
