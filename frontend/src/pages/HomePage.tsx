import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { api, isTauri, type SystemStats } from "../services/tauri";
import styles from "./HomePage.module.css";

function Gauge({ label, pct, text }: { label: string; pct: number; text: string }) {
  return (
    <div className={styles.gauge}>
      <svg viewBox="0 0 120 120">
        <circle cx="60" cy="60" r="56" className={styles.ticks} />
        <circle cx="60" cy="60" r="46" className={styles.track} />
        <circle cx="60" cy="60" r="46" className={styles.value} pathLength={100} strokeDasharray={`${pct} 100`} />
        <text x="60" y="66">{text}</text>
      </svg>
      <span>{label}</span>
    </div>
  );
}

export function HomePage() {
  const [s, setStats] = useState<SystemStats | null>(null);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const load = () => {
      setNow(new Date());
      if (isTauri()) api.getSystemStats().then(setStats).catch(() => setStats(null));
    };
    load();
    const id = setInterval(load, 3000);
    return () => clearInterval(id);
  }, []);

  const cpu = s ? Math.round(s.cpu_usage) : 0;
  const ram = s ? Math.round((s.ram_used_mb / Math.max(s.ram_total_mb, 1)) * 100) : 0;
  const disk = s ? Math.round((s.storage_used_gb / Math.max(s.storage_total_gb, 1)) * 100) : 0;

  return (
    <div className={styles.page}>
      <div className={styles.side}>
        <Gauge label="Processor" pct={cpu} text={s ? `${cpu}%` : "--"} />
        <Gauge label="Memory" pct={ram} text={s ? `${ram}%` : "--"} />
      </div>
      <Link to="/chat" state={{ listen: true }} className={styles.reactor} aria-label="Talk to Alvéon">
        <svg viewBox="0 0 400 400">
          <circle cx="200" cy="200" r="190" className={styles.spin} strokeDasharray="2 8" strokeWidth="10" />
          <circle cx="200" cy="200" r="165" className={styles.spinBack} strokeDasharray="180 40 60 40" strokeWidth="3" />
          <circle cx="200" cy="200" r="138" className={styles.spin} strokeDasharray="60 12" strokeWidth="16" opacity=".45" />
          <circle cx="200" cy="200" r="112" strokeWidth="1" />
          <circle cx="200" cy="200" r="96" className={styles.spinBack} strokeDasharray="26 8" strokeWidth="14" />
          <circle cx="200" cy="200" r="74" strokeWidth="3" />
        </svg>
        <strong>ALVÉON</strong>
      </Link>
      <div className={styles.side}>
        <Gauge label="Storage" pct={disk} text={s ? `${disk}%` : "--"} />
        <div className={styles.clock}>
          <b>{now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</b>
          <span>{now.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" })}</span>
        </div>
      </div>
      <p className={styles.hint}>Click the reactor and speak.</p>
    </div>
  );
}
