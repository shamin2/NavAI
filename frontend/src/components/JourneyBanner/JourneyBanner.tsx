import { Plus } from "lucide-react";
import styles from "./JourneyBanner.module.scss";

interface JourneyBannerProps {
  onNewJourney: () => void;
}

function JourneyBanner({ onNewJourney }: JourneyBannerProps) {
  return (
    <section className={styles.banner}>
      <div>
        <span className={styles.eyebrow}>YOUR NEXT DESTINATION</span>
        <h2>Where are we going?</h2>
        <p>Plan smarter. Travel further.</p>
      </div>

      <button className={styles.newTrip} onClick={onNewJourney}>
        <Plus size={18} />
        New journey
      </button>
    </section>
  );
}

export default JourneyBanner;