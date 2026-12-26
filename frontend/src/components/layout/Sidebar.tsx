import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  MessageSquare,
  Cpu,
  Mic,
  Activity,
  Settings,
} from "lucide-react";
import styles from "./Sidebar.module.css";
import clsx from "clsx";

const navItems = [
  { to: "/", icon: LayoutDashboard, label: "Command Centre", end: true },
  { to: "/chat", icon: MessageSquare, label: "AI Chat" },
  { to: "/models", icon: Cpu, label: "Model Centre" },
  { to: "/voice", icon: Mic, label: "Voice Centre" },
  { to: "/system", icon: Activity, label: "System Centre" },
  { to: "/settings", icon: Settings, label: "Settings" },
];

export function Sidebar() {
  return (
    <aside className={styles.sidebar}>
      <nav className={styles.nav}>
        {navItems.map(({ to, icon: Icon, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              clsx(styles.navItem, isActive && styles.active)
            }
          >
            <Icon size={20} strokeWidth={1.75} />
            <span className={styles.label}>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className={styles.footer}>
        <div className={styles.versionBadge}>v0.1.0</div>
      </div>
    </aside>
  );
}