import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import SideBar from "../SideBar/SideBar.jsx";
import Header from "./Header.jsx";
import styles from "./layout.module.css";

const desktopBreakpoint = "(min-width: 992px)";

function Layout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isDesktop, setIsDesktop] = useState(
    () => window.matchMedia(desktopBreakpoint).matches,
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia(desktopBreakpoint);
    const updateBreakpoint = (event) => {
      setIsDesktop(event.matches);
      if (event.matches) setIsSidebarOpen(false);
    };

    updateBreakpoint(mediaQuery);
    mediaQuery.addEventListener("change", updateBreakpoint);
    return () => mediaQuery.removeEventListener("change", updateBreakpoint);
  }, []);

  const toggleSidebar = () => {
    if (isDesktop) {
      setIsSidebarCollapsed((collapsed) => !collapsed);
    } else {
      setIsSidebarOpen((open) => !open);
    }
  };

  const closeMobileSidebar = () => setIsSidebarOpen(false);

  return (
    <div className={styles.layout}>
      <SideBar
        isOpen={isSidebarOpen}
        isCollapsed={isSidebarCollapsed}
        onNavigate={closeMobileSidebar}
      />
      {isSidebarOpen && !isDesktop && (
        <button
          type="button"
          className={styles.backdrop}
          onClick={closeMobileSidebar}
          aria-label="Close navigation"
        />
      )}
      <div className={styles.main}>
        <Header
          isDesktop={isDesktop}
          isSidebarOpen={isSidebarOpen}
          isSidebarCollapsed={isSidebarCollapsed}
          onToggleSidebar={toggleSidebar}
        />
        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default Layout;
