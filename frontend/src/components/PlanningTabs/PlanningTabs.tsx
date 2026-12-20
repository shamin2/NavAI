import { Sparkles, Navigation } from "lucide-react";
import type { PlanningMode } from "../../types/planning";
import styles from "./PlanningTabs.module.scss";

interface PlanningTabsProps {
  mode: PlanningMode;
  onChange: (mode: PlanningMode) => void;
}

function PlanningTabs({ mode, onChange }: PlanningTabsProps) {
  return (
    <div className={styles.tabs}>
      <button
        className={mode === "ai" ? styles.active : ""}
        aria-pressed={mode === "ai"}
        onClick={() => onChange("ai")}
      >
        <Sparkles size={15} />
        Smart planning
      </button>

      <button
        className={mode === "manual" ? styles.active : ""}
        aria-pressed={mode === "manual"}
        onClick={() => onChange("manual")}
      >
        <Navigation size={15} />
        Manual
      </button>
    </div>
  );
}

export default PlanningTabs;