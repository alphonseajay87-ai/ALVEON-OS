import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import styles from "./ApiPanel.module.css";

const PRESETS = [
  ["OpenAI", "https://api.openai.com/v1"],
  ["Anthropic", "https://api.anthropic.com/v1"],
  ["Google Gemini", "https://generativelanguage.googleapis.com/v1beta/openai"],
  ["Groq", "https://api.groq.com/openai/v1"],
  ["OpenRouter", "https://openrouter.ai/api/v1"],
];

export interface ApiStatus { base_url: string; model: string; has_key: boolean; enabled: boolean }

/** Hidden panel: Ctrl+Shift+A on any page. */
export function ApiPanel() {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState(PRESETS[0][1]);
  const [model, setModel] = useState("");
  const [key, setKey] = useState("");
  const [enabled, setEnabled] = useState(true);
  const [saved, setSaved] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.code === "KeyA") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    setKey("");
    setMessage("");
    if (!open) return;
    invoke<ApiStatus>("api_status").then((s) => {
      setSaved(s.has_key);
      if (!s.has_key) return;
      setUrl(s.base_url);
      setModel(s.model);
      setEnabled(s.enabled);
    }).catch(() => {});
  }, [open]);

  if (!open) return null;

  const save = async (test: boolean) => {
    setMessage(test ? "Testing…" : "");
    try {
      await invoke("api_save", { baseUrl: url, model, key, enabled });
      setKey("");
      setSaved(true);
      window.dispatchEvent(new Event("api-changed"));
      if (test) await invoke("api_chat", { messages: [{ role: "user", content: "Reply with OK" }] });
      setMessage(test ? "It works." : "Saved.");
    } catch (e) {
      setMessage(String(e));
    }
  };

  const remove = async () => {
    try {
      await invoke("api_clear");
      setSaved(false);
      setModel("");
      window.dispatchEvent(new Event("api-changed"));
      setMessage("Key removed. Back to local AI.");
    } catch (e) {
      setMessage(String(e));
    }
  };

  return (
    <div className={styles.backdrop} onClick={() => setOpen(false)}>
      <form className={styles.panel} onClick={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); save(false); }}>
        <h2>Online AI</h2>
        <label>Provider
          <select value={PRESETS.some((p) => p[1] === url) ? url : ""} onChange={(e) => setUrl(e.target.value)}>
            {PRESETS.map(([name, u]) => <option key={u} value={u}>{name}</option>)}
            <option value="">Other</option>
          </select>
        </label>
        <label>Address<input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…/v1" /></label>
        <label>Model<input value={model} onChange={(e) => setModel(e.target.value)} placeholder="Model name from your provider" /></label>
        <label>API key<input type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} placeholder={saved ? "Saved. Leave empty to keep it" : "Paste your key"} /></label>
        <label className={styles.check}><input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} /> Use online AI</label>
        <p>When on, what you say and type is sent to this provider.</p>
        <div className={styles.row}>
          <button type="submit">Save</button>
          <button type="button" onClick={() => save(true)}>Save and test</button>
          <button type="button" onClick={remove} disabled={!saved}>Remove key</button>
          <button type="button" onClick={() => setOpen(false)}>Close</button>
        </div>
        {message && <output>{message}</output>}
      </form>
    </div>
  );
}
