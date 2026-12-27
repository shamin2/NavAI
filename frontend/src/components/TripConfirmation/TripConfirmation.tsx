import {CheckCircle2, MapPin, Navigation, Clock3, LoaderCircle, X, Save} from "lucide-react";
import type { TripPlan } from "../../types/plan";
import styles from "./TripConfirmation.module.scss";

interface TripConfirmationProps {
  plan: TripPlan;
  loading: boolean;
  saved: boolean;
  error: string;
  onConfirm: () => Promise<void>;
  onCancel: () => Promise<void>;
}

function TripConfirmation({
  plan,
  loading,
  saved,
  error,
  onConfirm,
  onCancel
}: TripConfirmationProps) {
  const hasStops = plan.stops.length > 0;
  const timeLabel = hasStops ? "Estimated total with stops" : "Estimated drive time";
  const durationSeconds = hasStops ? plan.totalDurationSeconds : plan.route.durationSeconds;

  return (
    <section className={styles.confirmation}>
      <div className={styles.header}>
        <CheckCircle2 size={20} />
        <h3>{saved ? "Journey saved" : "Review your journey"}</h3>
      </div>

      <div className={styles.locations}>
        <div className={styles.location}>
          <Navigation size={17} />
          <div>
            <small>Starting point</small>
            <strong>{plan.origin.name}</strong>
          </div>
        </div>

        {plan.stops.map((stop, index) => (
          <div className={styles.location} key={`${stop.placeId}-${index}`}>
            <MapPin size={17} />
            <div>
              <small>Stop {index + 1}</small>
              <strong>{stop.name}</strong>
              <span>{stop.durationMinutes} min estimated stop</span>
            </div>
          </div>
        ))}

        <div className={styles.location}>
          <MapPin size={17} />
          <div>
            <small>Destination</small>
            <strong>{plan.destination.name}</strong>
          </div>
        </div>
      </div>

      <div className={styles.duration}>
        <Clock3 size={16} />
        <span>{timeLabel}: {Math.ceil(durationSeconds / 60)} min</span>
      </div>

      {error && <p className={styles.error} role="alert">{error}</p>}

      {saved ? (
        <div className={styles.success} role="status">
          <CheckCircle2 size={17} />
          Your trip has been saved to trip history.
        </div>
      ) : (
        <div className={styles.actions}>
          <button
            className={styles.cancel}
            disabled={loading}
            onClick={() => void onCancel()}
          >
            <X size={16} />
            Cancel
          </button>

          <button
            className={styles.confirm}
            disabled={loading}
            onClick={() => void onConfirm()}
          >
            {loading ? <LoaderCircle className={styles.spinner} size={16} /> : <Save size={16} />}
            {loading ? "Processing..." : "Confirm trip"}
          </button>
        </div>
      )}
    </section>
  );
}

export default TripConfirmation;