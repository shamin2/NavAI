import { useState, useRef, useEffect } from "react";
import type { Coordinate } from "../types/maps";

export function useLocation() {
  const [location, setLocation] = useState<Coordinate | null>(null);
  const [tracking, setTracking] = useState(false);
  const [error, setError] = useState("");
  const watchId = useRef<number | null>(null);

  function startTracking() {
    if (watchId.current !== null) return;

    if (!navigator.geolocation) {
      setError("Location services are not supported by your browser.");
      return;
    }

    setError("");
    setTracking(true);

    watchId.current = navigator.geolocation.watchPosition(
      position => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        });

        setError("");
      },
      error => {
        setError(
          error.code === 1
            ? "Location permission denied. You can still plan routes manually."
            : "Unable to retrieve your location."
        );

        stopTracking();
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 5000
      }
    );
  }

  function stopTracking() {
    if (watchId.current !== null) {
      navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
    }

    setTracking(false);
    setLocation(null);
  }

  useEffect(() => {
    return () => {
      if (watchId.current !== null) {
        navigator.geolocation.clearWatch(watchId.current);
      }
    };
  }, []);

  return {
    location,
    tracking,
    error,
    startTracking,
    stopTracking
  };
}