import { useEffect, useRef, useState } from "react";
import { computeRoute } from "../services/maps.service";
import { calculateDistance, distanceFromRoute } from "../utils/distance";
import { getErrorMessage } from "../utils/error";
import type { Coordinate, Route } from "../types/maps";
import type { TripPlan } from "../types/plan";

const offRouteThreshold = 100;
const arrivalThreshold = 50;
const recalculationCooldown = 15000;

export function useNavigation(plan: TripPlan | null | undefined, location: Coordinate | null) {
  const [updatedRoute, setUpdatedRoute] = useState<Route | null>(null);
  const [recalculating, setRecalculating] = useState(false);
  const [error, setError] = useState("");
  const [completedStops, setCompletedStops] = useState(0);
  const [arrived, setArrived] = useState(false);

  const lastRecalculation = useRef(0);
  const requestPending = useRef(false);
  const requestVersion = useRef(0);

  useEffect(() => {
    requestVersion.current++;
    requestPending.current = false;
    lastRecalculation.current = 0;

    setUpdatedRoute(null);
    setRecalculating(false);
    setCompletedStops(0);
    setArrived(false);
    setError("");
  }, [plan]);

  useEffect(() => {
    if (!plan || !location || arrived) return;

    const nextStop = plan.stops[completedStops];

    if (nextStop && calculateDistance(location, nextStop) <= arrivalThreshold) {
      setCompletedStops(previous => previous + 1);
      return;
    }

    if (!nextStop && calculateDistance(location, plan.destination) <= arrivalThreshold) {
      setArrived(true);
      return;
    }

    const currentRoute = updatedRoute ?? plan.route;
    const distance = distanceFromRoute(location, currentRoute.geometry);

    if (
      distance <= offRouteThreshold ||
      requestPending.current ||
      Date.now() - lastRecalculation.current < recalculationCooldown
    ) return;

    async function recalculate() {
      if (!plan || !location) return;

      const version = requestVersion.current;

      requestPending.current = true;
      lastRecalculation.current = Date.now();

      setRecalculating(true);
      setError("");

      try {
        const remainingStops = plan.stops.slice(completedStops);

        const route = await computeRoute([
          location,
          ...remainingStops,
          plan.destination
        ]);

        if (version === requestVersion.current) {
          setUpdatedRoute(route);
        }
      } catch (error) {
        if (version === requestVersion.current) {
          setError(getErrorMessage(error));
        }
      } finally {
        if (version === requestVersion.current) {
          setRecalculating(false);
          requestPending.current = false;
        }
      }
    }

    void recalculate();
  }, [plan, location, updatedRoute, completedStops, arrived]);

  return {
    route: updatedRoute ?? plan?.route,
    recalculating,
    completedStops,
    arrived,
    error
  };
}