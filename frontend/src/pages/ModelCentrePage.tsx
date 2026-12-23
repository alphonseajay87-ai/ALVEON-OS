import { useState, useEffect, useCallback } from "react";
import { RefreshCw, Download, Trash2, Check, Loader2 } from "lucide-react";
import { api, isTauri, type ModelInfo } from "../services/tauri";
import styles from "./ModelCentrePage.module.css";

function formatSize(bytes: number): string {
  if (bytes < 1e9) return `${(bytes / 1e6).toFixed(0)} MB`;
  return `${(bytes / 1e9).toFixed(1)} GB`;
}

const RECOMMENDED = [
  {
    name: "qwen2.5:3b-instruct",
    label: "Qwen 2.5 3B Instruct",
    description: "Balanced quality and resource usage. Good starting point.",
    size: "~2 GB",
  },
  {
    name: "qwen2.5:1.5b-instruct",
    label: "Qwen 2.5 1.5B Instruct",
    description: "Lightweight option for systems with limited RAM.",
    size: "~1 GB",
  },
  {
    name: "phi3:mini",
    label: "Phi-3 Mini",
    description: "Strong small model from Microsoft.",
    size: "~2.3 GB",
  },
];

export function ModelCentrePage() {
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [activeModel, setActiveModel] = useState("");
  const [ollamaOk, setOllamaOk] = useState(false);
  const [ollamaVersion, setOllamaVersion] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [pulling, setPulling] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!isTauri()) return;
    setLoading(true);
    setError(null);
    try {
      const status = await api.checkOllamaStatus();
      setOllamaOk(status.available);
      setOllamaVersion(status.version);
      if (status.available) {
        const list = await api.listModels();
        setModels(list);
      } else {
        setModels([]);
      }
      const settings = await api.getSettings();
      setActiveModel(settings.active_model || "");
    } catch (e: any) {
      setError(e?.toString?.() || "Failed to refresh");
      setOllamaOk(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const selectModel = async (name: string) => {
    if (!isTauri()) return;
    try {
      const settings = await api.getSettings();
      settings.active_model = name;
      await api.saveSettings(settings);
      setActiveModel(name);
      setMessage(`Active model set to ${name}`);
    } catch (e: any) {
      setError(e?.toString?.() || "Failed to save");
    }
  };

  const pull = async (name: string) => {
    if (!isTauri() || !ollamaOk) return;
    setPulling(name);
    setError(null);
    setMessage(null);
    try {
      await api.pullModel(name);
      setMessage(`Model ${name} downloaded successfully`);
      await refresh();
    } catch (e: any) {
      setError(e?.toString?.() || "Pull failed");
    } finally {
      setPulling(null);
    }
  };

  const remove = async (name: string) => {
    if (!isTauri() || !confirm(`Delete model "${name}"?`)) return;
    setError(null);
    try {
      await api.deleteModel(name);
      if (activeModel === name) {
        const settings = await api.getSettings();
        settings.active_model = "";
        await api.saveSettings(settings);
        setActiveModel("");
      }
      setMessage(`Model ${name} deleted`);
      await refresh();
    } catch (e: any) {
      setError(e?.toString?.() || "Delete failed");
    }
  };

  const installedNames = new Set(models.map((m) => m.name));

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Model Centre</h1>
          <p className={styles.subtitle}>Manage local AI models via Ollama</p>
        </div>
        <button className={styles.refreshBtn} onClick={refresh} disabled={loading}>
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </header>

      <section className={styles.statusCard}>
        <div className={styles.statusRow}>
          <span className={`status-dot ${ollamaOk ? "online" : "offline"}`} />
          <span>
            {ollamaOk
              ? `Ollama online${ollamaVersion ? ` · v${ollamaVersion}` : ""}`
              : "Ollama is not connected"}
          </span>
        </div>
        {!ollamaOk && (
          <p className={styles.hint}>
            Ensure Ollama is installed and running on this machine (
            <code>http://localhost:11434</code>).
          </p>
        )}
        {activeModel && (
          <p className={styles.hint}>
            Active model: <strong>{activeModel}</strong>
          </p>
        )}
      </section>

      {error && <div className={styles.errorBanner}>{error}</div>}
      {message && <div className={styles.successBanner}>{message}</div>}

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Installed Models</h2>
        {models.length === 0 ? (
          <div className={styles.emptyState}>
            <p>No models detected.</p>
            <p className="text-muted">
              Once Ollama is running, available models will appear here.
            </p>
          </div>
        ) : (
          <div className={styles.modelGrid}>
            {models.map((m) => (
              <div key={m.name} className={styles.modelCard}>
                <div className={styles.modelInfo}>
                  <h3>
                    {m.name}{" "}
                    {activeModel === m.name && (
                      <span className={styles.activeBadge}>Active</span>
                    )}
                  </h3>
                  <p>
                    {m.details?.parameter_size || ""}{" "}
                    {m.details?.quantization_level || ""}
                  </p>
                  <span className={styles.sizeTag}>{formatSize(m.size)}</span>
                </div>
                <div className={styles.cardActions}>
                  {activeModel !== m.name && (
                    <button className={styles.selectBtn} onClick={() => selectModel(m.name)}>
                      <Check size={16} /> Select
                    </button>
                  )}
                  <button className={styles.deleteBtn} onClick={() => remove(m.name)}>
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Recommended Models</h2>
        <div className={styles.modelGrid}>
          {RECOMMENDED.map((r) => (
            <div key={r.name} className={styles.modelCard}>
              <div className={styles.modelInfo}>
                <h3>{r.label}</h3>
                <p>{r.description}</p>
                <span className={styles.sizeTag}>{r.size}</span>
              </div>
              {installedNames.has(r.name) ? (
                <button className={styles.selectBtn} disabled>
                  <Check size={16} /> Installed
                </button>
              ) : (
                <button
                  className={styles.downloadBtn}
                  disabled={!ollamaOk || pulling === r.name}
                  onClick={() => pull(r.name)}
                >
                  {pulling === r.name ? (
                    <>
                      <Loader2 size={16} className="animate-spin" /> Downloading…
                    </>
                  ) : (
                    <>
                      <Download size={16} /> Download
                    </>
                  )}
                </button>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
