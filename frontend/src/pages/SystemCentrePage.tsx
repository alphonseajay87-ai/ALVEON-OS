import { useState, useEffect, useCallback } from "react";
import { api, isTauri, type SystemStats, type OllamaStatus } from "../services/tauri";
import { localVoices } from "../services/voice";
import styles from "./SystemCentrePage.module.css";

export function SystemCentrePage() {
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [ollama, setOllama] = useState<OllamaStatus | null>(null);
  const [activeModel, setActiveModel] = useState("");
  const [version, setVersion] = useState("0.1.0");

  const refresh = useCallback(async () => {
    if (!isTauri()) return;
    try {
      const [s, o, settings, app] = await Promise.all([
        api.getSystemStats(),
        api.checkOllamaStatus(),
        api.getSettings(),
        api.getAppVersion(),
      ]);
      setStats(s);
      setOllama(o);
      setActiveModel(settings.active_model || "");
      setVersion(app.version);
    } catch {
      // outside Tauri
    }
  }, []);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 3000);
    return () => clearInterval(id);
  }, [refresh]);

  const ramPct = stats
    ? Math.round((stats.ram_used_mb / Math.max(stats.ram_total_mb, 1)) * 100)
    : 0;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>System Centre</h1>
          <p className={styles.subtitle}>Live hardware and runtime monitoring</p>
        </div>
      </header>

      <div className={styles.grid}>
        <div className={styles.card}>
          <h3>CPU</h3>
          <div className={styles.metric}>
            <span className={styles.bigValue}>
              {stats ? Math.round(stats.cpu_usage) : "—"}
            </span>
            <span className={styles.unit}>%</span>
          </div>
          <div className={styles.bar}>
            <div
              className={styles.barFill}
              style={{ width: `${stats ? Math.min(stats.cpu_usage, 100) : 0}%` }}
            />
          </div>
        </div>

        <div className={styles.card}>
          <h3>Memory</h3>
          <div className={styles.metric}>
            <span className={styles.bigValue}>{stats ? ramPct : "—"}</span>
            <span className={styles.unit}>%</span>
          </div>
          <p className="text-muted">
            {stats
              ? `${(stats.ram_used_mb / 1024).toFixed(1)} / ${(stats.ram_total_mb / 1024).toFixed(1)} GB`
              : "—"}
          </p>
          <div className={styles.bar}>
            <div className={styles.barFill} style={{ width: `${ramPct}%` }} />
          </div>
        </div>

        <div className={styles.card}>
          <h3>Storage</h3>
          <div className={styles.metric}>
            <span className={styles.bigValue}>
              {stats ? stats.storage_used_gb.toFixed(0) : "—"}
            </span>
            <span className={styles.unit}>GB</span>
          </div>
          <p className="text-muted">
            {stats
              ? `${stats.storage_used_gb.toFixed(0)} / ${stats.storage_total_gb.toFixed(0)} GB`
              : "—"}
          </p>
        </div>

        <div className={styles.card}>
          <h3>Host</h3>
          <div className={styles.metric}>
            <span className={styles.bigValueSmall}>
              {stats?.hostname || "—"}
            </span>
          </div>
          <p className="text-muted">
            {stats ? `${stats.os_name} ${stats.os_version}` : "—"}
          </p>
        </div>
      </div>

      <section className={styles.runtimeSection}>
        <h2 className={styles.sectionTitle}>Runtime Status</h2>
        <div className={styles.runtimeGrid}>
          <div className={styles.runtimeItem}>
            <span className={`status-dot ${ollama?.available ? "online" : "offline"}`} />
            <div>
              <strong>Ollama</strong>
              <p className="text-muted">
                {ollama?.available
                  ? `Connected${ollama.version ? ` · v${ollama.version}` : ""}`
                  : ollama?.error || "Not connected"}
              </p>
            </div>
          </div>
          <div className={styles.runtimeItem}>
            <span className={`status-dot ${activeModel ? "online" : "offline"}`} />
            <div>
              <strong>AI Model</strong>
              <p className="text-muted">{activeModel || "None selected"}</p>
            </div>
          </div>
          <div className={styles.runtimeItem}>
            <span className={`status-dot ${localVoices().length ? "online" : "offline"}`} />
            <div>
              <strong>Voice Engine</strong>
              <p className="text-muted">{localVoices().length ? "Windows offline speech" : "No offline voices found"}</p>
            </div>
          </div>
          <div className={styles.runtimeItem}>
            <span className="status-dot online" />
            <div>
              <strong>ALVÉON OS</strong>
              <p className="text-muted">v{version} — Running</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
