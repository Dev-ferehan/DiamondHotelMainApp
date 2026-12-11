import { Menu, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import AdminUserMenu from "../AdminUserMenu/AdminUserMenu.jsx";
import styles from "./layout.module.css";

function Header({
  isDesktop,
  isSidebarOpen,
  isSidebarCollapsed,
  onToggleSidebar,
}) {
  const ToggleIcon =
    isDesktop ?
      isSidebarCollapsed ? PanelLeftOpen
      : PanelLeftClose
    : isSidebarOpen ? X
    : Menu;
  const expanded = isDesktop ? !isSidebarCollapsed : isSidebarOpen;
  const label =
    isDesktop ?
      isSidebarCollapsed ? "Expand sidebar"
      : "Collapse sidebar"
    : isSidebarOpen ? "Close navigation"
    : "Open navigation";

  return (
    <header className={styles.header}>
      <div className="d-flex align-items-center gap-3">
        <button
          type="button"
          className={styles.toggleButton}
          onClick={onToggleSidebar}
          aria-label={label}
          aria-controls="admin-sidebar"
          aria-expanded={expanded}
          title={label}
        >
          <ToggleIcon size={20} aria-hidden="true" />
        </button>
        <span className={styles.headerTitle}>Diamond Hotel</span>
      </div>
      <AdminUserMenu />
    </header>
  );
}

export default Header;
