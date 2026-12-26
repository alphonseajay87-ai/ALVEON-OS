import { useState, useEffect, useRef, type ReactNode, type CSSProperties } from "react";
import { useNavigate } from "react-router-dom";
import { invoke } from "@tauri-apps/api/core";
import type { ApiStatus } from "../components/ApiPanel";
import {
  Home, Monitor, Folder, LayoutGrid, CirclePlay, Settings, Wifi, Cloud, CloudSun, CloudRain, CloudSnow, Sun,
  BatteryFull, Maximize, Code2, Music, Youtube, Chrome, FileText, Calculator, TerminalSquare, Plus, Volume2, Bell, X,
} from "lucide-react";
import { api, isTauri, type SystemStats, type ChatMessage } from "../services/tauri";
import { toggleFullscreen } from "../services/fullscreen";
import { listen, speak, stopSpeaking, useVoiceState } from "../services/voice";
import { extractScript, setVolume } from "../services/assistant";
import { runAgent, getReminders, saveReminders, autoModel, type Reminder } from "../services/agent";
import styles from "./HomePage.module.css";
import { Frame, Core, Globe, NetworkRadar } from "../components/layout/HudDecor";

const PARIS = { lat: 48.8566, lon: 2.3522 };

const box = (x: number, y: number, w: number, h: number): CSSProperties => ({ left: x, top: y, width: w, height: h });

function Panel({ title, at, children }: { title: string; at: CSSProperties; children: ReactNode }) {
  return (
    <section className={styles.panel} style={at}>
      <h3>{title}</h3>
      {children}
    </section>
  );
}

function skyIcon(code: number, size: number) {
  const Icon = code === 0 ? Sun : code <= 2 ? CloudSun : (code >= 71 && code <= 77) || code === 85 || code === 86 ? CloudSnow : code >= 51 ? CloudRain : Cloud;
  return <Icon size={size} strokeWidth={1.4} />;
}

interface Weather {
  temperature_2m: number; relative_humidity_2m: number; wind_speed_10m: number; surface_pressure: number; weather_code: number;
  days: { date: string; code: number; max: number; min: number }[];
}

export function HomePage() {
  const navigate = useNavigate();
  const voice = useVoiceState();
  const [scale, setScale] = useState(1);
  const [now, setNow] = useState(new Date());
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [ram, setRam] = useState<number[]>(Array(40).fill(0));
  const [battery, setBattery] = useState<{ level: number; charging: boolean; left: number } | null>(null);
  const [online, setOnline] = useState(navigator.onLine);
  const [weather, setWeather] = useState<Weather | null>(null);
  const [reminders, setReminders] = useState<Reminder[]>(getReminders);
  const [log, setLog] = useState<{ title: string; text: string; time: string }[]>([]);
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState("");
  const [volume, setVol] = useState(() => Number(localStorage.getItem("volume") ?? 50));
  const [auto, setAuto] = useState(autoModel.get);
  const [model, setModel] = useState("");
  const history = useRef<ChatMessage[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const note = (title: string, text: string) =>
    setLog((l) => [{ title, text, time: new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) }, ...l].slice(0, 3));

  const show = (text: string) => {
    setAnswer(text);
    speak(text.slice(0, 400));
  };

  const runPending = async (script: string) => {
    setBusy(true);
    try {
      const out = await api.runPowershell(script);
      show(out ? `Done, sir. ${out.slice(0, 300)}` : "Done, sir.");
      note("COMMAND", "Completed");
    } catch (e) {
      show(`That failed, sir. ${String(e).slice(0, 200)}`);
      note("COMMAND", "Failed");
    }
    setBusy(false);
  };

  const ask = async (raw: string) => {
    const text = raw.trim();
    if (!text || busy) return;
    setInput("");
    stopSpeaking();
    const pending = extractScript(answer);
    if (pending && /^(confirm|yes|run it|do it|oui|vas-y)[.!]?$/i.test(text)) return runPending(pending);
    setBusy(true);
    setAnswer("Processing…");
    try {
      const result = await runAgent(text, history.current);
      history.current = [...history.current, { role: "user", content: text }, { role: "assistant", content: result.reply }].slice(-10);
      if (result.model) setModel(result.model);
      note(text.toUpperCase().slice(0, 28), result.reply.replace(/```[\s\S]*?```/g, "").slice(0, 44));
      show(result.reply);
    } catch (e) {
      show(String(e));
    }
    setBusy(false);
  };

  // the latest ask(), so a voice result never uses a stale one
  const askRef = useRef(ask);
  askRef.current = ask;

  const hear = async () => {
    if (voice === "speaking") return stopSpeaking();
    try {
      const heard = await listen();
      if (heard) await askRef.current(heard);
      else setAnswer("I didn't catch that, sir.");
    } catch (e) {
      setAnswer(String(e));
    }
  };

  useEffect(() => {
    const fit = () => setScale(Math.min(window.innerWidth / 1536, window.innerHeight / 864));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  useEffect(() => {
    const tick = () => {
      setNow(new Date());
      setOnline(navigator.onLine);
      const list = getReminders();
      const due = list.filter((r) => !r.done && r.at <= Date.now());
      if (due.length) {
        saveReminders(list.map((r) => (due.some((d) => d.id === r.id) ? { ...r, done: true } : r)));
        due.forEach((r) => note("REMINDER", r.title));
        speak(`Sir, a reminder: ${due.map((r) => r.title).join(", ")}`);
      }
    };
    const load = () => {
      if (!isTauri()) return;
      api.getSystemStats().then((s) => {
        setStats(s);
        setRam((h) => [...h.slice(1), s.ram_used_mb / Math.max(s.ram_total_mb, 1)]);
      }).catch(() => {});
    };
    const update = () => setReminders(getReminders());
    window.addEventListener("reminders", update);
    load();
    const a = setInterval(tick, 1000);
    const b = setInterval(load, 3000);
    const showModel = async () => {
      if (!isTauri()) return;
      const online = await invoke<ApiStatus>("api_status").catch(() => null);
      if (online?.enabled && online.has_key) setModel(`online: ${online.model}`);
      else api.getSettings().then((s) => setModel(s.active_model)).catch(() => {});
    };
    showModel();
    window.addEventListener("api-changed", showModel);

    (navigator as any).getBattery?.().then((bat: any) => {
      const read = () => setBattery({ level: Math.round(bat.level * 100), charging: bat.charging, left: bat.dischargingTime });
      read();
      bat.onlevelchange = bat.onchargingchange = bat.ondischargingtimechange = read;
    });

    return () => {
      clearInterval(a);
      clearInterval(b);
      window.removeEventListener("reminders", update);
      window.removeEventListener("api-changed", showModel);
    };
  }, []);

  useEffect(() => {
    const load = () =>
      fetch(`https://api.open-meteo.com/v1/forecast?latitude=${PARIS.lat}&longitude=${PARIS.lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,surface_pressure,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=Europe%2FParis&forecast_days=6`)
        .then((r) => r.json())
        .then((d) =>
          setWeather({
            ...d.current,
            days: d.daily.time.slice(1).map((date: string, i: number) => ({
              date,
              code: d.daily.weather_code[i + 1],
              max: Math.round(d.daily.temperature_2m_max[i + 1]),
              min: Math.round(d.daily.temperature_2m_min[i + 1]),
            })),
          })
        )
        .catch(() => setWeather(null));
    load();
    const id = setInterval(load, 15 * 60 * 1000);
    return () => clearInterval(id);
  }, []);

  const act = (command: string) => () => ask(command);
  const launch = (script: string) => () => api.runPowershell(script).catch((e) => setAnswer(String(e)));
  const type = (start: string) => () => {
    setInput(start);
    inputRef.current?.focus();
  };

  const pct = stats
    ? [
        ["CPU", Math.round(stats.cpu_usage)],
        ["RAM", Math.round((stats.ram_used_mb / Math.max(stats.ram_total_mb, 1)) * 100)],
        ["DISK", Math.round((stats.storage_used_gb / Math.max(stats.storage_total_gb, 1)) * 100)],
      ]
    : [["CPU", 0], ["RAM", 0], ["DISK", 0]];

  const nav = [
    { icon: Home, label: "HOME", go: () => navigate("/") },
    { icon: Monitor, label: "SYSTEM", go: () => navigate("/system") },
    { icon: Folder, label: "FILES", go: launch("Start-Process explorer.exe") },
    { icon: LayoutGrid, label: "APPS", go: launch("Start-Process explorer.exe shell:AppsFolder") },
    { icon: CirclePlay, label: "MEDIA", go: launch("Start-Process 'https://music.youtube.com'") },
    { icon: Settings, label: "SETTINGS", go: () => navigate("/settings") },
  ];

  const apps = [
    { icon: Code2, label: "VS CODE", run: act("open visual studio code") },
    { icon: Music, label: "SPOTIFY", run: act("open spotify") },
    { icon: Youtube, label: "YOUTUBE", run: act("open youtube") },
    { icon: Chrome, label: "CHROME", run: act("open chrome") },
    { icon: FileText, label: "NOTES", run: act("open notepad") },
    { icon: Calculator, label: "CALCULATOR", run: launch("Start-Process calc.exe") },
    { icon: TerminalSquare, label: "TERMINAL", run: launch("Start-Process powershell.exe") },
    { icon: Plus, label: "MORE", run: launch("Start-Process explorer.exe shell:AppsFolder") },
  ];

  const upcoming = reminders.filter((r) => !r.done).sort((a, b) => a.at - b.at).slice(0, 3);
  const pending = extractScript(answer);
  const hoursLeft = battery && Number.isFinite(battery.left)
    ? `TIME LEFT: ${Math.floor(battery.left / 3600)}H ${Math.floor((battery.left % 3600) / 60)}M`
    : "";

  return (
    <div className={styles.screen}>
      <div className={styles.stage} style={{ transform: `translate(-50%, -50%) scale(${scale})` }}>
        <Frame />
        <div className={styles.brand} style={box(40, 34, 300, 60)}>
          <span className={styles.logo} />
          <div><b>ALVÉON</b><small>AI ASSISTANT</small></div>
        </div>
        <div className={styles.top} style={box(564, 0, 410, 54)}>
          <small>{online ? "SYSTEM ONLINE" : "OFFLINE"}</small>
          <b>ALVÉON OS</b>
          <small>VER 0.1.0</small>
        </div>
        <div className={styles.network} style={box(1122, 74, 180, 50)}>
          <Wifi size={32} />
          <div>NETWORK<br />{online ? "CONNECTED" : "NO CONNECTION"}</div>
        </div>
        <div className={styles.clock} style={box(1340, 28, 160, 80)}>
          <small>{now.toLocaleDateString("en-GB", { weekday: "long" }).toUpperCase()}</small>
          <small>{now.toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" }).toUpperCase()}</small>
          <b>{now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}<i>:{String(now.getSeconds()).padStart(2, "0")}</i></b>
        </div>

        <button className={styles.full} style={{ left: 1356, top: 114 }} onClick={toggleFullscreen}>
          <Maximize size={15} /> FULL SCREEN · F11
        </button>

        <nav className={styles.nav} style={box(22, 150, 124, 384)}>
          {nav.map(({ icon: Icon, label, go }, i) => (
            <button key={label} onClick={go} className={i === 0 ? styles.current : ""}>
              <Icon size={24} strokeWidth={1.6} />{label}
            </button>
          ))}
        </nav>

        <Panel title="SYSTEM STATUS" at={box(210, 92, 286, 150)}>
          <div className={styles.gauges}>
            {pct.map(([label, value]) => (
              <svg key={label} viewBox="0 0 80 80">
                <circle cx="40" cy="40" r="32" className={styles.track} />
                <circle cx="40" cy="40" r="32" className={styles.value} pathLength={100} strokeDasharray={`${value} 100`} />
                <text x="40" y="34">{label}</text>
                <text x="40" y="52" className={styles.num}>{stats ? `${value}%` : "--"}</text>
              </svg>
            ))}
          </div>
        </Panel>

        <Panel title={battery ? "BATTERY" : "POWER"} at={box(210, 250, 266, 104)}>
          <div className={styles.battery}>
            <BatteryFull size={46} />
            <b>{battery ? `${battery.level}%` : "AC"}</b>
            <small>{battery ? (battery.charging ? "CHARGING" : "DISCHARGING") : "MAINS POWER"}<br />{hoursLeft}</small>
          </div>
        </Panel>

        <Panel title="MEMORY MODULE" at={box(210, 362, 258, 150)}>
          <div className={styles.bars}>
            {ram.map((v, i) => <i key={i} style={{ height: `${Math.max(v * 75 + 25 * Math.abs(Math.sin(i * 1.7)), 8)}%`, animationDelay: `${(i % 13) * -0.17}s` }} />)}
          </div>
          <p className={styles.processing}>{busy ? "PROCESSING…" : "STANDING BY"}</p>
          <button
            className={styles.auto}
            onClick={() => { autoModel.set(!auto); setAuto(!auto); }}
          >
            AUTO MODEL: {auto ? "ON" : "OFF"}
          </button>
          <small className={styles.model}>{model || "NO MODEL"}</small>
        </Panel>

        <Panel title="QUICK LAUNCH" at={box(210, 520, 300, 180)}>
          <div className={styles.apps}>
            {apps.map(({ icon: Icon, label, run }) => (
              <button key={label} onClick={run}><Icon size={28} strokeWidth={1.6} />{label}</button>
            ))}
          </div>
        </Panel>

        <button className={`${styles.reactor} ${styles[voice]} ${busy ? styles.busy : ""}`} style={box(538, 150, 460, 460)} onClick={hear} aria-label="Talk to ALVÉON">
          <Core />
          <b>ALVÉON</b>
          <small>{busy ? "WORKING…" : voice === "listening" ? "LISTENING…" : "HOW CAN I HELP YOU?"}</small>
        </button>

        {answer && (
          <div className={styles.answer} style={{ left: 533, top: 72, width: 470 }}>
            <button className={styles.close} onClick={() => { stopSpeaking(); setAnswer(""); }} aria-label="Close"><X size={16} /></button>
            <p>{answer.replace(/```(powershell|ps1)?/gi, "")}</p>
            {pending && <button className={styles.run} onClick={() => runPending(pending)} disabled={busy}>RUN COMMAND</button>}
          </div>
        )}

        <div className={`${styles.wave} ${voice !== "idle" || busy ? styles.active : ""}`} style={box(530, 638, 476, 104)}>
          <form onSubmit={(e) => { e.preventDefault(); ask(input); }}>
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={voice === "listening" ? "I'M LISTENING…" : voice === "speaking" ? "SPEAKING…" : "TYPE OR SPEAK A COMMAND"}
            />
          </form>
          <div>{Array.from({ length: 84 }, (_, i) => <i key={i} style={{ animationDelay: `${(i % 9) * 0.09}s`, height: 6 + 46 * Math.abs(Math.sin(i / 4.3) * Math.sin(i / 13 + 0.5)) }} />)}</div>
        </div>

        <Panel title="WEATHER – PARIS, FRANCE" at={box(1056, 146, 420, 228)}>
          {weather ? (
            <>
              <div className={styles.now}>
                {skyIcon(weather.weather_code, 62)}
                <b>{Math.round(weather.temperature_2m)}°C</b>
                <dl>
                  <dt>HUMIDITY</dt><dd>{weather.relative_humidity_2m}%</dd>
                  <dt>WIND</dt><dd>{Math.round(weather.wind_speed_10m)} KM/H</dd>
                  <dt>PRESSURE</dt><dd>{Math.round(weather.surface_pressure)} HPA</dd>
                </dl>
              </div>
              <div className={styles.days}>
                {weather.days.map((d) => (
                  <div key={d.date}>
                    {new Date(d.date).toLocaleDateString("en-GB", { weekday: "short" }).toUpperCase()}
                    {skyIcon(d.code, 24)}
                    <span>{d.max}° / {d.min}°</span>
                  </div>
                ))}
              </div>
            </>
          ) : <p className={styles.empty}>NO WEATHER DATA</p>}
        </Panel>

        <Panel title="UPCOMING EVENTS" at={box(1056, 384, 420, 128)}>
          {upcoming.length ? upcoming.map((r) => (
            <div key={r.id} className={styles.event}>
              <span>• {r.title.toUpperCase()}</span>
              <time>{new Date(r.at).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }).toUpperCase()}</time>
              <button onClick={() => saveReminders(getReminders().filter((x) => x.id !== r.id))} aria-label="Remove"><X size={12} /></button>
            </div>
          )) : <p className={styles.empty}>SAY "REMIND ME TO TRAIN AT 18:00"</p>}
        </Panel>

        <Panel title="NOTIFICATIONS" at={box(1056, 524, 420, 190)}>
          {log.length ? log.map((n, i) => (
            <div key={i} className={styles.note}>
              <Bell size={18} />
              <div><b>{n.title}</b><span>{n.text}</span></div>
              <time>{n.time}</time>
            </div>
          )) : <p className={styles.empty}>NOTHING NEW</p>}
        </Panel>

        <div className={styles.globe} style={box(8, 596, 192, 192)}><Globe /></div>
        <small className={styles.coords} style={{ left: 40, top: 808 }}>LAT: {PARIS.lat}° N<br />LON: {PARIS.lon}° E</small>
        <NetworkRadar />

        <div className={styles.dock} style={box(423, 772, 690, 48)}>
          <button onClick={hear}>VOICE COMMAND</button>
          <button onClick={type("google ")}>SMART SEARCH</button>
          <button onClick={act("open calendar")}>CALENDAR</button>
          <button onClick={type("remind me to ")}>REMINDERS</button>
          <button onClick={launch("Start-Process ms-clock:")}>ALARMS</button>
        </div>

        <label className={styles.volume} style={box(1184, 824, 164, 30)}>
          <Volume2 size={20} />
          <input
            type="range"
            min="0"
            max="100"
            value={volume}
            onChange={(e) => setVol(Number(e.target.value))}
            onPointerUp={() => { localStorage.setItem("volume", String(volume)); launch(setVolume(volume))(); }}
          />
        </label>
        <button className={styles.chat} style={{ left: 290, top: 788 }} onClick={() => navigate("/chat")}>OPEN CHAT</button>
      </div>
    </div>
  );
}
