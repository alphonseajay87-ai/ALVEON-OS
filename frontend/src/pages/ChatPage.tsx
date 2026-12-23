import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Send, Mic, Plus, Trash2, Loader2, Volume2, VolumeX } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { api, isTauri, type Conversation, type ChatMessage } from "../services/tauri";
import { SYSTEM_PROMPT, quickCommand, extractScript } from "../services/assistant";
import { listen, speak, stopSpeaking, useVoiceState } from "../services/voice";
import styles from "./ChatPage.module.css";

interface UiMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: string;
  isStreaming?: boolean;
}

function uid() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function nowIso() {
  return new Date().toISOString();
}

export function ChatPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeModel, setActiveModel] = useState<string>("");
  const [ollamaOk, setOllamaOk] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const voice = useVoiceState();
  const listening = voice === "listening";
  const location = useLocation();
  const navigate = useNavigate();
  const mounted = useRef(true);
  const ready = useRef(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      stopSpeaking();
    };
  }, []);
  const bottomRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    async function init() {
      if (!isTauri()) return;
      try {
        const [settings, convos, status] = await Promise.all([
          api.getSettings(),
          api.listConversations(),
          api.checkOllamaStatus(),
        ]);
        setActiveModel(settings.active_model || "");
        setConversations(convos);
        setOllamaOk(status.available);
        setVoiceOn(settings.auto_speak);
        ready.current = true;
        setLoaded(true);
      } catch {
        // Running outside Tauri or backend not ready
      }
    }
    init();
  }, []);

  const persistConversation = useCallback(
    async (id: string, title: string, msgs: UiMessage[]) => {
      if (!isTauri()) return;
      const convo: Conversation = {
        id,
        title,
        created_at: msgs[0]?.timestamp || nowIso(),
        updated_at: nowIso(),
        messages: msgs.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          timestamp: m.timestamp,
        })),
      };
      await api.saveConversation(convo);
      const updated = await api.listConversations();
      setConversations(updated);
    },
    []
  );

  const startNewConversation = () => {
    setActiveId(null);
    setMessages([]);
    setError(null);
  };

  const loadConversation = async (id: string) => {
    if (!isTauri()) return;
    const convo = await api.getConversation(id);
    if (convo) {
      setActiveId(convo.id);
      setMessages(
        convo.messages.map((m) => ({
          id: m.id,
          role: m.role as UiMessage["role"],
          content: m.content,
          timestamp: m.timestamp,
        }))
      );
    }
  };

  const deleteConvo = async (id: string) => {
    if (!isTauri()) return;
    await api.deleteConversation(id);
    const updated = await api.listConversations();
    setConversations(updated);
    if (activeId === id) startNewConversation();
  };

  const reply_ = (base: UiMessage[], content: string) => {
    const all: UiMessage[] = [...base, { id: uid(), role: "assistant", content, timestamp: nowIso() }];
    setMessages(all);
    if (voiceOn && mounted.current) speak(content.slice(0, 400));
    return all;
  };

  const save = (id: string, msgs: UiMessage[]) =>
    persistConversation(id, msgs[0].content.slice(0, 48), msgs);

  const execute = async (script: string, base: UiMessage[], id: string, done = "Done, sir.") => {
    setLoading(true);
    setError(null);
    let result: string;
    try {
      const out = await api.runPowershell(script);
      result = out ? `${done}\n\n~~~\n${out.slice(0, 4000)}\n~~~` : done;
    } catch (e) {
      result = `That failed, sir.\n\n~~~\n${String(e).slice(0, 2000)}\n~~~`;
    }
    await save(id, reply_(base, result));
    setLoading(false);
  };

  const hear = async () => {
    setError(null);
    try {
      const heard = await listen();
      if (!mounted.current) return;
      if (heard) await sendMessage(heard);
      else setError("I didn't catch that. Press the mic and try again.");
    } catch (e) {
      setError(`Microphone failed: ${e}`);
    }
  };

  const sendMessage = async (spoken?: string) => {
    const text = (spoken ?? input).trim();
    if (!text || loading) return;

    const quick = quickCommand(text);
    if (!quick && !activeModel) {
      setError("No model selected. Go to Model Centre and choose a model.");
      return;
    }

    setError(null);
    setInput("");

    const userMsg: UiMessage = {
      id: uid(),
      role: "user",
      content: text,
      timestamp: nowIso(),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    let convoId = activeId;
    if (!convoId) {
      convoId = uid();
      setActiveId(convoId);
    }

    if (quick) {
      await execute(quick.script, nextMessages, convoId, `${quick.say}, sir.`);
      return;
    }
    setLoading(true);

    try {
      const history: ChatMessage[] = [
        { role: "system", content: SYSTEM_PROMPT },
        ...nextMessages.map((m) => ({ role: m.role, content: m.content })),
      ];

      const reply = await api.chatCompletion(activeModel, history);

      await save(convoId, reply_(nextMessages, reply));
    } catch (e: any) {
      setError(e?.toString?.() || "Failed to get response from the model.");
    } finally {
      setLoading(false);
    }
  };

  // arriving from the reactor on the home screen
  useEffect(() => {
    if (!loaded || !location.state?.listen) return;
    navigate(location.pathname, { replace: true, state: null });
    hear();
  }, [loaded, location.state]);

  const toggleVoice = async () => {
    stopSpeaking();
    setVoiceOn(!voiceOn);
    if (ready.current) {
      const settings = await api.getSettings();
      await api.saveSettings({ ...settings, auto_speak: !voiceOn });
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className={styles.page}>
      <aside className={styles.history}>
        <div className={styles.historyHeader}>
          <h2>Conversations</h2>
          <button className={styles.iconBtn} title="New conversation" onClick={startNewConversation}>
            <Plus size={18} />
          </button>
        </div>
        <div className={styles.historyList}>
          {conversations.length === 0 ? (
            <div className={styles.emptyHistory}>
              <p>No conversations yet</p>
            </div>
          ) : (
            conversations.map((c) => (
              <div
                key={c.id}
                className={`${styles.historyItem} ${activeId === c.id ? styles.active : ""}`}
                onClick={() => loadConversation(c.id)}
              >
                <span className={styles.historyTitle}>{c.title || "Untitled"}</span>
                <button
                  className={styles.deleteBtn}
                  title="Delete"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteConvo(c.id);
                  }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))
          )}
        </div>
      </aside>

      <div className={styles.chatArea}>
        <div className={styles.messages}>
          {messages.length === 0 ? (
            <div className={styles.welcomeMessage}>
              <div className={styles.welcomeOrb}>
                <svg width="40" height="40" viewBox="0 0 32 32" fill="none">
                  <circle cx="16" cy="16" r="14" stroke="url(#cg)" strokeWidth="1.5" />
                  <circle cx="16" cy="16" r="6" fill="url(#cg)" />
                  <defs>
                    <linearGradient id="cg" x1="0" y1="0" x2="32" y2="32">
                      <stop stopColor="#9beeff" />
                      <stop offset="1" stopColor="#22d3ff" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>
              <h2>ALVÉON</h2>
              <p>
                {ollamaOk
                  ? activeModel
                    ? `Ready · Model: ${activeModel}`
                    : "Ollama is online. Select a model in Model Centre to begin."
                  : "Connect Ollama and select a model to start a conversation. All processing stays on this machine."}
              </p>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`${styles.bubble} ${m.role === "user" ? styles.user : styles.assistant}`}
              >
                <div className={styles.bubbleContent}>
                  {m.role === "assistant" ? (
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
                  ) : (
                    m.content
                  )}
                  {m.role === "assistant" && extractScript(m.content) && (
                    <button
                      className={styles.runBtn}
                      disabled={loading}
                      onClick={() => execute(extractScript(m.content)!, messages, activeId ?? uid())}
                    >
                      Run command
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
          {loading && (
            <div className={`${styles.bubble} ${styles.assistant}`}>
              <div className={styles.bubbleContent}>
                <Loader2 size={18} className="animate-spin" /> Thinking…
              </div>
            </div>
          )}
          {error && <div className={styles.errorBanner}>{error}</div>}
          <div ref={bottomRef} />
        </div>

        <div className={styles.inputBar}>
          <button className={styles.iconBtn} title="Speak a command" onClick={hear} disabled={loading || listening}>
            {listening ? <Loader2 size={20} className="animate-spin" /> : <Mic size={20} />}
          </button>
          <button
            className={styles.iconBtn}
            title={voiceOn ? "Mute Alvéon" : "Unmute Alvéon"}
            onClick={toggleVoice}
          >
            {voiceOn ? <Volume2 size={20} /> : <VolumeX size={20} />}
          </button>
          <input
            type="text"
            className={styles.input}
            placeholder={
              listening ? "Listening…" : "Try: open notepad"
            }
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            disabled={loading}
          />
          <button
            className={styles.sendBtn}
            disabled={loading || !input.trim()}
            title="Send"
            onClick={() => sendMessage()}
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
          </button>
        </div>
      </div>
    </div>
  );
}
