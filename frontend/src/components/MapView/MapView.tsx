
import { useEffect, useMemo } from "react";
import {
  MapContainer,
  TileLayer,
  Polyline,
  CircleMarker,
  Popup,
  useMap
} from "react-leaflet";
import { LocateFixed, LoaderCircle } from "lucide-react";
import type { LatLngTuple } from "leaflet";
import type { TripPlan } from "../../types/plan";
import type { Coordinate, Route } from "../../types/maps";
import styles from "./MapView.module.scss";

const defaultCenter: LatLngTuple = [47.5615, -52.7126];

interface MapViewProps {
  plan?: TripPlan | null;
  route?: Route;
  location?: Coordinate | null;
  tracking: boolean;
  recalculating: boolean;
  onToggleLocation: () => void;
}

function RouteBounds({ coordinates }: { coordinates: LatLngTuple[] }) {
  const map = useMap();

  useEffect(() => {
    if (coordinates.length > 0) {
      map.fitBounds(coordinates, {
        padding: [45, 45],
        maxZoom: 16
      });
    }
  }, [map, coordinates]);

  return null;
}

function CurrentLocation({ location, follow }: { location: Coordinate; follow: boolean }) {
  const map = useMap();

  useEffect(() => {
    if (follow) {
      map.setView([location.latitude, location.longitude], 15);
    }
  }, [map, location, follow]);

  return (
    <CircleMarker
      center={[location.latitude, location.longitude]}
      radius={9}
      pathOptions={{
        color: "#ffffff",
        fillColor: "#3b82f6",
        fillOpacity: 1,
        weight: 3
      }}
    >
      <Popup>Your current location</Popup>
    </CircleMarker>
  );
}

function MapView({
  plan,
  route,
  location,
  tracking,
  recalculating,
  onToggleLocation
}: MapViewProps) {
  const displayedRoute = route ?? plan?.route;

  const coordinates = useMemo<LatLngTuple[]>(() =>
    displayedRoute?.geometry.map(point => [
      point.latitude,
      point.longitude
    ]) ?? [], [displayedRoute]);

  return (
    <section className={styles.mapPanel}>
      <div className={styles.mapLabel}>
        <span />
        {recalculating ? "Recalculating route..." : plan ? "Planned route" : "Route preview"}
      </div>

      <button
        className={`${styles.locationButton} ${tracking ? styles.active : ""}`}
        onClick={onToggleLocation}
        aria-label={tracking ? "Stop location tracking" : "Use current location"}
        aria-pressed={tracking}
        title={tracking ? "Stop location tracking" : "Use current location"}
      >
        {tracking && !location ? <LoaderCircle size={20} /> : <LocateFixed size={20} />}
      </button>

      <MapContainer
        center={defaultCenter}
        zoom={13}
        className={styles.map}
        scrollWheelZoom
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors | Powered by <a href="https://www.geoapify.com/">Geoapify</a> | Routing: <a href="https://project-osrm.org/">OSRM</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          className={styles.mapTiles}
          maxZoom={19}
        />

        {plan && (
          <>
            <Polyline
              positions={coordinates}
              pathOptions={{
                color: "#d5fa53",
                weight: 5,
                opacity: 0.9
              }}
            />

            <CircleMarker
              center={[plan.origin.latitude, plan.origin.longitude]}
              radius={9}
              pathOptions={{
                color: "#ffffff",
                fillColor: "#22c55e",
                fillOpacity: 1,
                weight: 3
              }}
            >
              <Popup>
                <strong>Starting point</strong>
                <p>{plan.origin.name}</p>
                <small>{plan.origin.address}</small>
              </Popup>
            </CircleMarker>

            {plan.stops.map((stop, index) => (
              <CircleMarker
                key={`${stop.placeId}-${index}`}
                center={[stop.latitude, stop.longitude]}
                radius={8}
                pathOptions={{
                  color: "#ffffff",
                  fillColor: "#f59e0b",
                  fillOpacity: 1,
                  weight: 2
                }}
              >
                <Popup>
                  <strong>Stop {index + 1}</strong>
                  <p>{stop.name}</p>
                  <small>{stop.address}</small>
                  <p>Estimated stop: {stop.durationMinutes} min</p>
                </Popup>
              </CircleMarker>
            ))}

            <CircleMarker
              center={[plan.destination.latitude, plan.destination.longitude]}
              radius={9}
              pathOptions={{
                color: "#ffffff",
                fillColor: "#ef4444",
                fillOpacity: 1,
                weight: 3
              }}
            >
              <Popup>
                <strong>Destination</strong>
                <p>{plan.destination.name}</p>
                <small>{plan.destination.address}</small>
              </Popup>
            </CircleMarker>

            <RouteBounds coordinates={coordinates} />
          </>
        )}

        {location && <CurrentLocation location={location} follow={!plan} />}
      </MapContainer>

      {plan && (
        <div className={styles.legend}>
          <div><span className={styles.origin} />Origin</div>
          <div><span className={styles.stop} />Stop</div>
          <div><span className={styles.destination} />Destination</div>
          {location && <div><span className={styles.current} />You</div>}
        </div>
      )}
    </section>
  );
}

export default MapView;
