import { useState } from "react";
import {
  MapPin,
  Navigation,
  LoaderCircle,
  LocateFixed,
  CheckCircle2,
  X
} from "lucide-react";
import LocationSearch from "../LocationSearch/LocationSearch";
import type { Coordinate, Location } from "../../types/maps";
import type { ManualPlanRequest } from "../../types/plan";
import styles from "./ManualPlanner.module.scss";

interface ManualPlannerProps {
  loading: boolean;
  onPlan: (request: ManualPlanRequest) => Promise<void>;
}

function ManualPlanner({ loading, onPlan }: ManualPlannerProps) {
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [selectedOrigin, setSelectedOrigin] = useState<Location | null>(null);
  const [selectedDestination, setSelectedDestination] = useState<Location | null>(null);
  const [currentLocation, setCurrentLocation] = useState<Coordinate | null>(null);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");

  function getCurrentLocation() {
    if (loading || searching || locating) return;

    setLocationError("");

    if (!navigator.geolocation) {
      setLocationError("Location services are not supported by your browser.");
      return;
    }

    setLocating(true);

    navigator.geolocation.getCurrentPosition(
      position => {
        setCurrentLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        });

        setOrigin("");
        setSelectedOrigin(null);
        setLocating(false);
      },
      error => {
        setLocationError(
          error.code === 1
            ? "Location permission denied. Please enter your starting point manually."
            : "Unable to get your location. Please try again or enter an address."
        );

        setLocating(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 5000
      }
    );
  }

  function clearCurrentLocation() {
    setCurrentLocation(null);
    setLocationError("");
  }

  async function handlePlan() {
    if (
      (!selectedOrigin && !currentLocation) ||
      !selectedDestination ||
      loading ||
      searching ||
      locating
    ) return;

    await onPlan({
      origin: currentLocation ? undefined : origin.trim(),
      originPlaceId: currentLocation ? undefined : selectedOrigin?.placeId,
      originCoordinates: currentLocation ?? undefined,
      destination: destination.trim(),
      destinationPlaceId: selectedDestination.placeId
    });
  }

  return (
    <div className={styles.planner}>
      <div className={styles.heading}>
        <h3>Plan your route</h3>
        <p>Search by place name, address or use your current location.</p>
      </div>

      <div className={styles.originSection}>
        {currentLocation ? (
          <div className={styles.currentLocation}>
            <CheckCircle2 size={20} />

            <div>
              <strong>Current location</strong>
              <small>GPS location selected</small>
            </div>

            <button
              type="button"
              aria-label="Clear current location"
              disabled={loading || searching}
              onClick={clearCurrentLocation}
            >
              <X size={16} />
            </button>
          </div>
        ) : (
          <>
            <LocationSearch
              id="origin"
              label="Starting point"
              placeholder="Search starting location"
              icon={MapPin}
              query={origin}
              selectedLocation={selectedOrigin}
              disabled={loading || locating}
              searching={searching}
              onQueryChange={setOrigin}
              onSelect={setSelectedOrigin}
              onSearchingChange={setSearching}
            />

            <div className={styles.separator}>
              <span>or</span>
            </div>

            <button
              type="button"
              className={styles.locationButton}
              disabled={loading || searching || locating}
              onClick={getCurrentLocation}
            >
              {locating ? (
                <LoaderCircle className={styles.spinner} size={17} />
              ) : (
                <LocateFixed size={17} />
              )}

              {locating ? "Getting your location..." : "Use my current location"}
            </button>
          </>
        )}

        {locationError && (
          <p className={styles.error} role="alert">
            {locationError}
          </p>
        )}
      </div>

      <LocationSearch
        id="destination"
        label="Destination"
        placeholder="Search destination"
        icon={Navigation}
        query={destination}
        selectedLocation={selectedDestination}
        disabled={loading || locating}
        searching={searching}
        onQueryChange={setDestination}
        onSelect={setSelectedDestination}
        onSearchingChange={setSearching}
      />

      <button
        type="button"
        className={styles.planButton}
        disabled={
          (!selectedOrigin && !currentLocation) ||
          !selectedDestination ||
          loading ||
          searching ||
          locating
        }
        onClick={() => void handlePlan()}
      >
        {loading ? (
          <LoaderCircle className={styles.spinner} size={17} />
        ) : (
          <Navigation size={17} />
        )}

        {loading ? "Calculating route..." : "Calculate route"}
      </button>
    </div>
  );
}

export default ManualPlanner;