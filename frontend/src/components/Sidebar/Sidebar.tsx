import { Navigation, LayoutGrid, History, Settings2, UserRound } from "lucide-react";
import { NavLink } from "react-router-dom";
import styles from "./Sidebar.module.scss";

const navigationItems = [
  { path: "/", label: "Dashboard", icon: LayoutGrid },
  { path: "/history", label: "Trip history", icon: History },
  { path: "/preferences", label: "Preferences", icon: Settings2 }
];

function Sidebar() {
  return (
    <aside className={styles.sidebar}>
      <NavLink to="/" className={styles.logo} aria-label="NavAI home">
        <Navigation size={24} fill="currentColor" />
      </NavLink>

      <nav className={styles.navigation}>
        {navigationItems.map(({ path, label, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === "/"}
            title={label}
            aria-label={label}
            className={({ isActive }) =>
              `${styles.navItem} ${isActive ? styles.active : ""}`
            }
          >
            <Icon size={22} strokeWidth={1.8} />
          </NavLink>
        ))}
      </nav>

      <div className={styles.profile} title="Demo User">
        <UserRound size={20} />
      </div>
    </aside>
  );
}

export default Sidebar;