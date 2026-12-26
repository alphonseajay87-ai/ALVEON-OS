import { useState, useEffect } from "react";
import { api, isTauri, type AppSettings } from "../services/tauri";
import styles from "./SettingsPage.module.css";

const defaultSettings: AppSettings = {
  active_model: "",
  ollama_host: "http://localhost:11434",
  auto_speak: true,
  voice_id: "",
  speaking_rate: 1.0,
  volume: 0.8,
  reduce_motion: false,
  show_system_stats: true,
};

export function SettingsPage() {
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [version, setVersion] = useState("0.1.0");
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      if (!isTauri()) return;
      try {
        const [s, app] = await Promise.all([
          api.getSettings(),
          api.getAppVersion(),
        ]);
        setSettings(s);
        setVersion(app.version);
      } catch {
        // outside tauri
      }
    }
    load();
  }, []);

  const update = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  };

  const save = async () => {
    if (!isTauri()) return;
    setError(null);
    try {
      await api.saveSettings(settings);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e: any) {
      setError(e?.toString?.() || "Failed to save");
    }
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Settings</h1>
          <p className={styles.subtitle}>Application preferences and configuration</p>
        </div>
        <button className={styles.saveBtn} onClick={save}>
          {saved ? "Saved ✓" : "Save Changes"}
        </button>
      </header>

      {error && <div className={styles.errorBanner}>{error}</div>}

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>General</h2>
        <div className={styles.card}>
          <div className={styles.row}>
            <div>
              <strong>Reduce motion</strong>
              <p className="text-muted">Minimize animations for performance</p>
            </div>
            <label className={styles.toggle}>
              <input
                type="checkbox"
                checked={settings.reduce_motion}
                onChange={(e) => update("reduce_motion", e.target.checked)}
              />
              <span className={styles.toggleTrack} />
            </label>
          </div>
          <div className={styles.row}>
            <div>
              <strong>Show system stats</strong>
              <p className="text-muted">Display live metrics on Command Centre</p>
            </div>
            <label className={styles.toggle}>
              <input
                type="checkbox"
                checked={settings.show_system_stats}
                onChange={(e) => update("show_system_stats", e.target.checked)}
              />
              <span className={styles.toggleTrack} />
            </label>
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>AI Configuration</h2>
        <div className={styles.card}>
          <div className={styles.field}>
            <label>Ollama Host</label>
            <input
              type="text"
              value={settings.ollama_host}
              onChange={(e) => update("ollama_host", e.target.value)}
              className={styles.input}
            />
          </div>
          <div className={styles.field}>
            <label>Active Model</label>
            <input
              type="text"
              value={settings.active_model || "None selected"}
              readOnly
              className={styles.input}
            />
            <p className="text-muted" style={{ marginTop: 6, fontSize: 12 }}>
              Change active model in the Model Centre
            </p>
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Voice</h2>
        <div className={styles.card}>
          <div className={styles.row}>
            <div>
              <strong>Automatic Speech</strong>
              <p className="text-muted">Speak AI responses automatically</p>
            </div>
            <label className={styles.toggle}>
              <input
                type="checkbox"
                checked={settings.auto_speak}
                onChange={(e) => update("auto_speak", e.target.checked)}
              />
              <span className={styles.toggleTrack} />
            </label>
          </div>
          <div className={styles.field}>
            <label>Volume ({Math.round(settings.volume * 100)}%)</label>
            <input
              type="range"
              min="0"
              max="100"
              value={Math.round(settings.volume * 100)}
              onChange={(e) => update("volume", Number(e.target.value) / 100)}
              style={{ width: "100%", accentColor: "var(--blue-electric)" }}
            />
          </div>
          <div className={styles.field}>
            <label>Speaking Rate ({settings.speaking_rate.toFixed(1)}x)</label>
            <input
              type="range"
              min="50"
              max="200"
              value={Math.round(settings.speaking_rate * 100)}
              onChange={(e) => update("speaking_rate", Number(e.target.value) / 100)}
              style={{ width: "100%", accentColor: "var(--blue-electric)" }}
            />
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Appearance</h2>
        <div className={styles.card}>
          <div className={styles.row}>
            <div>
              <strong>Theme</strong>
              <p className="text-muted">Midnight Blue (default)</p>
            </div>
            <span className={styles.badge}>Dark</span>
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>About ALVÉON</h2>
        <div className={styles.card}>
          <div className={styles.about}>
            <div className={styles.logo}>
              <svg width="48" height="48" viewBox="0 0 32 32" fill="none">
                <circle cx="16" cy="16" r="14" stroke="url(#ag)" strokeWidth="1.5" />
                <circle cx="16" cy="16" r="6" fill="url(#ag)" />
                <defs>
                  <linearGradient id="ag" x1="0" y1="0" x2="32" y2="32">
                    <stop stopColor="#f1f1f1" />
                    <stop offset="1" stopColor="#a2a2a2" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
            <div>
              <h3>ALVÉON OS</h3>
              <p>Version {version}</p>
              <p className="text-muted">
                Premium personal AI desktop environment.<br />
                Built for the ThinkCentre. Local-first. Privacy-respecting.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
