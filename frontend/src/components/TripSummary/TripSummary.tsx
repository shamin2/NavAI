import { Route, Clock3, MapPin } from "lucide-react";
import styles from "./TripSummary.module.scss";

interface TripSummaryProps {
  distanceMeters?: number;
  durationSeconds?: number;
  stopCount?: number;
}

function TripSummary({ distanceMeters, durationSeconds, stopCount }: TripSummaryProps) {
  const statistics = [
    {
      label: "Distance",
      value: distanceMeters !== undefined
        ? `${(distanceMeters / 1000).toFixed(2)} km`
        : "—",
      icon: Route
    },
    {
      label: "Estimated drive time",
      value: durationSeconds !== undefined
        ? `${Math.ceil(durationSeconds / 60)} min`
        : "—",
      icon: Clock3
    },
    {
      label: "Stops",
      value: stopCount !== undefined
        ? String(stopCount).padStart(2, "0")
        : "—",
      icon: MapPin
    }
  ];

  return (
    <div className={styles.summary}>
      {statistics.map(({ label, value, icon: Icon }) => (
        <div className={styles.statistic} key={label}>
          <div className={styles.label}>
            <span>{label}</span>
            <Icon size={16} />
          </div>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
}

export default TripSummary;