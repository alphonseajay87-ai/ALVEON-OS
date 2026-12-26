import { Outlet, useLocation } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { TitleBar } from "./TitleBar";
import styles from "./AppLayout.module.css";

export function AppLayout() {
  // the home screen is a full-window HUD with its own navigation
  if (useLocation().pathname === "/") return <Outlet />;

  return (
    <div className={styles.app}>
      <TitleBar />
      <div className={styles.body}>
        <Sidebar />
        <main className={styles.main}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}