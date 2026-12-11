import { Link, useLocation } from "react-router-dom";
import styles from "./sideBar.module.css";
import "../../../assets/css/admin/styles.css";
import { useAuth } from "../../../auth/AuthContext.jsx";

const navigationItems = [
  { label: "Dashboard", path: "/dashboard", icon: "bi-grid" },
  {
    label: "Reservation",
    path: "/reservation",
    icon: "bi-calendar-check",
  },
  { label: "Rooms", path: "/room", icon: "bi-door-closed" },
  { label: "Messages", path: "/messages", icon: "bi-chat-left-text" },
  { label: "Housekeeping", path: "/housekeeping", icon: "bi-house-door" },
  { label: "Inventory", path: "/inventory", icon: "bi-box-seam" },
  {
    label: "Manage Staff",
    path: "/admin/staff",
    icon: "bi-people",
    adminOnly: true,
  },
];

function SideBar({ isOpen, isCollapsed, onNavigate }) {
  const { pathname } = useLocation();
  const { role } = useAuth();
  const visibleItems = navigationItems.filter(
    (item) => !item.adminOnly || role === "admin",
  );

  return (
    <nav
      id="admin-sidebar"
      aria-label="Admin navigation"
      className={`${styles.sidebar} ${isOpen ? styles.open : ""} ${isCollapsed ? styles.collapsed : ""}`}
    >
       <Link className={styles.brand}
                to="/"
       
       >
        <i
          className="bi bi-grid-3x3-gap-fill text-success"
          aria-hidden="true"
        />
        <span className={styles.brandLabel}>Diamond Hotel</span>
      </Link>

      <ul className={styles.navList}>
        {visibleItems.map((item) => {
          const isActive =
            item.path === "/dashboard" ?
              pathname === item.path
            : pathname.startsWith(item.path);

          return (
            <li key={item.path} className={isActive ? styles.active : ""}>
              <Link
                to={item.path}
                onClick={onNavigate}
                title={isCollapsed ? item.label : undefined}
                aria-label={item.label}
              >
                <i
                  className={`bi ${item.icon} ${styles.navIcon}`}
                  aria-hidden="true"
                />
                <span className={styles.navLabel}>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export default SideBar;
