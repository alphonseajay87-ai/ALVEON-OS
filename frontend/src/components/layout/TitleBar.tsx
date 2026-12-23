import { useState, useEffect } from "react";
import { api, isTauri } from "../../services/tauri";
import styles from "./TitleBar.module.css";

export function TitleBar() {
  const [ollamaOk, setOllamaOk] = useState(false);
  const [model, setModel] = useState("");

  useEffect(() => {
    async function check() {
      if (!isTauri()) return;
      try {
        const [status, settings] = await Promise.all([
          api.checkOllamaStatus(),
          api.getSettings(),
        ]);
        setOllamaOk(status.available);
        setModel(settings.active_model || "");
      } catch {
        setOllamaOk(false);
      }
    }
    check();
    const id = setInterval(check, 8000);
    return () => clearInterval(id);
  }, []);

  return (
    <header className={styles.titleBar} data-tauri-drag-region>
      <div className={styles.brand} data-tauri-drag-region>
        <div className={styles.logoMark}>
          <svg width="18" height="18" viewBox="0 0 32 32" fill="none">
            <circle cx="16" cy="16" r="14" stroke="url(#grad)" strokeWidth="2" />
            <circle cx="16" cy="16" r="6" fill="url(#grad)" />
            <defs>
              <linearGradient id="grad" x1="0" y1="0" x2="32" y2="32">
                <stop stopColor="#9beeff" />
                <stop offset="1" stopColor="#22d3ff" />
              </linearGradient>
            </defs>
          </svg>
        </div>
        <span className={styles.appName}>ALVÉON</span>
        <span className={styles.version}>OS</span>
      </div>

      <div className={styles.statusCluster}>
        <div className={styles.statusItem}>
          <span className={`status-dot ${ollamaOk ? "online" : "offline"}`} title="Ollama status" />
          <span className={styles.statusLabel}>
            {ollamaOk
              ? model
                ? model
                : "AI Online"
              : "AI Offline"}
          </span>
        </div>
      </div>
    </header>
  );
}
