import { useLocation } from "react-router-dom";
import { useHealth } from "../../hooks/useHealth";
import styles from "./Header.module.scss";

const pageNames: Record<string, string> = {
  "/": "Journey planner",
  "/history": "Trip history",
  "/preferences": "Preferences"
};

function Header() {
  const location = useLocation();
  const connected = useHealth();

  return (
    <header className={styles.header}>
      <div className={styles.brand}>
        <h1>Nav<span>AI</span></h1>
        <span className={styles.separator}>/</span>
        <span className={styles.pageName}>
          {pageNames[location.pathname] || "Workspace"}
        </span>
      </div>

      <div className={styles.status}>
        <span
          className={`${styles.indicator}
            ${connected === true ? styles.online : ""}
            ${connected === false ? styles.offline : ""}`}
        />

        <span>
          {connected === null
            ? "Connecting..."
            : connected
              ? "API connected"
              : "API offline"}
        </span>
      </div>
    </header>
  );
}

export default Header;