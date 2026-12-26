import { useState, useEffect } from "react";
import { Mic, Play, Square } from "lucide-react";
import { api, isTauri, type AppSettings } from "../services/tauri";
import { listen, speak, stopSpeaking, localVoices, defaultVoice, useVoiceState } from "../services/voice";
import styles from "./VoiceCentrePage.module.css";

export function VoiceCentrePage() {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [voices, setVoices] = useState(localVoices);
  const [heard, setHeard] = useState("");
  const voice = useVoiceState();

  useEffect(() => {
    if (isTauri()) api.getSettings().then(setSettings).catch(() => {});
    const update = () => setVoices(localVoices());
    window.speechSynthesis?.addEventListener("voiceschanged", update);
    update();
    return () => {
      window.speechSynthesis?.removeEventListener("voiceschanged", update);
      stopSpeaking();
    };
  }, []);

  const change = async (patch: Partial<AppSettings>) => {
    if (!settings) return;
    const next = { ...settings, ...patch };
    setSettings(next);
    await api.saveSettings(next);
  };

  const selected = voices.find((v) => v.voiceURI === settings?.voice_id) ?? defaultVoice(voices);

  const test = () =>
    speak(
      selected?.lang.startsWith("fr")
        ? "Bonjour. Tous les systèmes sont opérationnels."
        : "Hello. All systems are online."
    );

  const testMic = async () => {
    setHeard("");
    try {
      setHeard((await listen()) || "Nothing heard.");
    } catch (e) {
      setHeard(String(e));
    }
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Voice Centre</h1>
          <p className={styles.subtitle}>Offline Windows speech</p>
        </div>
      </header>

      <section className={styles.statusCard}>
        <div className={styles.statusRow}>
          <span className={`status-dot ${voices.length ? "online" : "offline"}`} />
          <span>{voices.length ? `${voices.length} offline voices found` : "No offline voices found"}</span>
        </div>
        <p className={styles.hint}>
          Add voices or languages in Windows Settings, under Time &amp; language, Speech.
          Voice input listens in the language of the selected voice.
        </p>
        <label className={styles.hint}>
          <input
            type="checkbox"
            checked={settings?.auto_speak ?? false}
            onChange={(e) => change({ auto_speak: e.target.checked })}
          />{" "}
          Also speak replies to typed messages
        </label>
      </section>

      <div className={styles.grid}>
        <section className={styles.panel}>
          <h2 className={styles.sectionTitle}>Voices</h2>
          <div className={styles.voiceList}>
            {voices.map((v) => (
              <button
                key={v.voiceURI}
                className={`${styles.voiceItem} ${selected?.voiceURI === v.voiceURI ? styles.selected : ""}`}
                onClick={() => change({ voice_id: v.voiceURI })}
              >
                <div>
                  <strong>{v.name}</strong>
                  <span>{v.lang}</span>
                </div>
                {selected?.voiceURI === v.voiceURI && <span className={styles.check}>✓</span>}
              </button>
            ))}
          </div>
        </section>

        <section className={styles.panel}>
          <h2 className={styles.sectionTitle}>Test</h2>
          <div className={styles.controls}>
            <button className={styles.controlBtn} onClick={test} disabled={!voices.length} title="Play voice">
              <Play size={20} />
            </button>
            <button className={styles.controlBtn} onClick={stopSpeaking} disabled={voice !== "speaking"} title="Stop">
              <Square size={18} />
            </button>
            <button className={styles.controlBtn} onClick={testMic} disabled={voice === "listening"} title="Test microphone">
              <Mic size={20} />
            </button>
          </div>
          <p className="text-muted" style={{ fontSize: 13, marginTop: 12 }}>
            {voice === "listening" ? "Listening…" : heard}
          </p>
        </section>
      </div>
    </div>
  );
}
