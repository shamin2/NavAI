import axios from "axios";
import { Cache } from "../utils/cache.ts";
import { waitForNominatim } from "../utils/rateLimiter.ts";
import type { Location, NearbyPlace, PlaceCategory, Coordinate, Route } from "../types/maps.ts";

const nominatimUrl = process.env.NOMINATIM_URL || "https://nominatim.openstreetmap.org";
const overpassUrl = process.env.OVERPASS_URL || "https://overpass.kumi.systems/api/interpreter";
const osrmUrl = process.env.OSRM_URL || "https://router.project-osrm.org";

// Cache configuration
const geocodeCache = new Cache<Location[]>(60 * 60 * 1000);
const nearbyCache = new Cache<NearbyPlace[]>(5 * 60 * 1000);
const routeCache = new Cache<Route>(5 * 60 * 1000);

interface NominatimPlace {
  place_id: number;
  name: string;
  display_name: string;
  lat: string;
  lon: string;
}

interface OverpassElement {
  id: number;
  type: string;
  lat?: number;
  lon?: number;
  center?: {
    lat: number;
    lon: number;
  };
  tags?: Record<string, string>;
}

interface OverpassResponse {
  elements: OverpassElement[];
  remark?: string;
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

// Search for a location
export async function geocodePlace(query: string) {
  const cacheKey = query.trim().toLowerCase();
  const cachedLocations = geocodeCache.get(cacheKey);

  if (cachedLocations !== undefined) {
    return cachedLocations;
  }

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

  const locations: Location[] = response.data.map(place => ({
    placeId: String(place.place_id),
    name: place.name || place.display_name,
    address: place.display_name,
    latitude: Number(place.lat),
    longitude: Number(place.lon)
  }));

  geocodeCache.set(cacheKey, locations);
  return locations;
}

// Search for nearby places
export async function searchNearbyPlaces(latitude: number, longitude: number, category: PlaceCategory, radius: number) {
  const cacheKey = `${latitude},${longitude},${category},${radius}`;
  const cachedPlaces = nearbyCache.get(cacheKey);

  if (cachedPlaces !== undefined) {
    console.log("Nearby places cache hit:", category);
    return cachedPlaces;
  }

  const startTime = Date.now();

  const query = `[out:json][timeout:5];nwr["amenity"="${category}"](around:${radius},${latitude},${longitude});out center;`;

  try {
    const response = await axios.post<OverpassResponse>(
      overpassUrl,
      `data=${encodeURIComponent(query)}`,
      {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "Accept": "application/json",
          "User-Agent": "NavAI-TechnicalAssessment/1.0"
        },
        responseType: "json",
        transitional: {
          silentJSONParsing: false
        },
        timeout: 6000
      }
    );

    console.log("Overpass status:", response.status);
    console.log("Overpass content type:", response.headers["content-type"]);

    // Validate the external provider response
    if (!response.data || !Array.isArray(response.data.elements)) {
      throw new Error("Invalid Overpass response format");
    }

    if (response.data.remark) {
      throw new Error("Overpass returned an incomplete query result");
    }

    const places: NearbyPlace[] = [];

    for (const place of response.data.elements) {
      const placeLatitude = place.lat ?? place.center?.lat;
      const placeLongitude = place.lon ?? place.center?.lon;

      if (
        typeof placeLatitude !== "number" ||
        typeof placeLongitude !== "number" ||
        !Number.isFinite(placeLatitude) ||
        !Number.isFinite(placeLongitude) ||
        Math.abs(placeLatitude) > 90 ||
        Math.abs(placeLongitude) > 180
      ) {
        continue;
      }

      const address = [
        place.tags?.["addr:housenumber"],
        place.tags?.["addr:street"],
        place.tags?.["addr:city"]
      ].filter(Boolean).join(" ");

      places.push({
        placeId: `${place.type}-${place.id}`,
        name: place.tags?.name || place.tags?.brand || "Unnamed place",
        address: address || "Address unavailable",
        latitude: placeLatitude,
        longitude: placeLongitude,
        category
      });
    }

    // Sort by approximate distance
    places.sort((first, second) => {
      const firstDistance = Math.hypot(
        first.latitude - latitude,
        (first.longitude - longitude) * Math.cos(latitude * Math.PI / 180)
      );

      const secondDistance = Math.hypot(
        second.latitude - latitude,
        (second.longitude - longitude) * Math.cos(latitude * Math.PI / 180)
      );

      return firstDistance - secondDistance;
    });

    const nearbyPlaces = places.slice(0, 10);

    nearbyCache.set(cacheKey, nearbyPlaces);

    console.log("Nearby places found:", nearbyPlaces.length);
    console.log("Nearby search time:", Date.now() - startTime, "ms");

    return nearbyPlaces;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      console.error("Overpass request failed:", {
        status: error.response?.status,
        code: error.code,
        contentType: error.response?.headers["content-type"],
        message: error.message
      });
    } else {
      console.error(
        "Nearby search failed:",
        error instanceof Error ? error.message : "Unknown error"
      );
    }

    console.error("Nearby search time:", Date.now() - startTime, "ms");

    throw new Error("Nearby place provider is unavailable");
  }
}

// Calculate driving route
export async function computeRoute(stops: Coordinate[]) {
  const coordinates = stops.map(stop => `${stop.longitude},${stop.latitude}`).join(";");
  const cachedRoute = routeCache.get(coordinates);

  if (cachedRoute !== undefined) {
    return cachedRoute;
  }

  const response = await axios.get<OSRMResponse>(`${osrmUrl}/route/v1/driving/${coordinates}`, {
    params: {
      overview: "full",
      geometries: "geojson",
      alternatives: false
    },
    timeout: 8000
  });

  const result = response.data.routes?.[0];

  if (response.data.code !== "Ok" || !result) {
    throw new Error("No route found");
  }

  const route: Route = {
    distanceMeters: Math.round(result.distance),
    durationSeconds: Math.round(result.duration),
    geometry: result.geometry.coordinates.map(([longitude, latitude]) => ({
      latitude,
      longitude
    }))
  };

  routeCache.set(coordinates, route);
  return route;
}