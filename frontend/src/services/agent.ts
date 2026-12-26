import { invoke } from "@tauri-apps/api/core";
import { api, type ChatMessage, type ModelInfo } from "./tauri";
import { SYSTEM_PROMPT, quickCommand } from "./assistant";

// ---------- reminders (stored on this PC) ----------
export interface Reminder { id: string; title: string; at: number; done?: boolean }

export function getReminders(): Reminder[] {
  try { return JSON.parse(localStorage.getItem("reminders") ?? "[]"); } catch { return []; }
}
export function saveReminders(list: Reminder[]) {
  localStorage.setItem("reminders", JSON.stringify(list));
  window.dispatchEvent(new Event("reminders"));
}

/** "remind me to call mum tomorrow at 18:30" */
export function parseReminder(text: string, now = new Date()): Reminder | null {
  const m = text.match(/^(?:remind me to|rappelle[- ]moi de)\s+(.+?)\s+(?:(tomorrow|demain)\s+)?(?:at|à)\s+(\d{1,2})(?:[:h](\d{2})?)?\s*(am|pm)?[.!]?$/i);
  if (!m) return null;
  const [, title, tomorrow, hh, mm, ap] = m;
  let h = Number(hh);
  if (ap?.toLowerCase() === "pm" && h < 12) h += 12;
  if (ap?.toLowerCase() === "am" && h === 12) h = 0;
  if (h > 23 || Number(mm ?? 0) > 59) return null;
  const at = new Date(now);
  at.setHours(h, Number(mm ?? 0), 0, 0);
  if (tomorrow || at.getTime() <= now.getTime()) at.setDate(at.getDate() + 1);
  return { id: String(now.getTime()), title, at: at.getTime() };
}

// ---------- model choice ----------
export const autoModel = {
  get: () => localStorage.getItem("autoModel") !== "off",
  set: (on: boolean) => localStorage.setItem("autoModel", on ? "on" : "off"),
};

/** Small model for short chat, coder model for code and PC tasks, biggest for hard questions. */
export function pickModel(text: string, models: ModelInfo[], active: string): string {
  const usable = models.filter((m) => !/embed/i.test(m.name)).sort((a, b) => a.size - b.size);
  if (!usable.length) return active;
  const smallest = usable[0].name;
  const biggest = usable[usable.length - 1].name;
  const coder = [...usable].reverse().find((m) => /coder|code/i.test(m.name))?.name;
  const general = usable.filter((m) => !/coder|code/i.test(m.name));
  if (/\b(code|script|powershell|python|bug|function|file|folder|rename|move|delete|install|fichier|dossier)\b/i.test(text))
    return coder ?? active;
  if (/\b(explain|why|analyse|analyze|compare|plan|write|essay|translate|explique|pourquoi|écris|rédige)\b/i.test(text) || text.length > 220)
    return general[general.length - 1]?.name ?? biggest;
  if (text.split(/\s+/).length <= 12) return general[0]?.name ?? smallest;
  return active;
}

// ---------- the assistant ----------
export interface AgentResult { reply: string; model?: string }

export const playSong = (query: string) => invoke<void>("youtube_play", { query });

export async function runAgent(text: string, history: ChatMessage[] = []): Promise<AgentResult> {
  const reminder = parseReminder(text);
  if (reminder) {
    saveReminders([...getReminders(), reminder]);
    return { reply: `Reminder set for ${new Date(reminder.at).toLocaleString("en-GB", { weekday: "long", hour: "2-digit", minute: "2-digit" })}, sir.` };
  }

  const quick = quickCommand(text);
  if (quick) {
    // risky actions are only proposed; the Run button (or saying "confirm") executes them
    if (quick.confirm) return { reply: `${quick.say}. Please confirm, sir.\n\n\`\`\`powershell\n${quick.script}\n\`\`\`` };
    if (quick.play) await playSong(quick.play);
    else await api.runPowershell(quick.script!);
    return { reply: `${quick.say}, sir.` };
  }

  const system: ChatMessage = { role: "system", content: SYSTEM_PROMPT };
  const messages = [system, ...history.slice(-10), { role: "user" as const, content: text }];
  const online = await invoke<{ enabled: boolean; has_key: boolean; model: string }>("api_status").catch(() => null);
  if (online?.enabled && online.has_key) {
    return runAction(await invoke<string>("api_chat", { messages }), `online: ${online.model}`);
  }

  const settings = await api.getSettings();
  const models = await api.listModels(settings.ollama_host);
  const model = autoModel.get()
    ? pickModel(text, models, settings.active_model || models[0]?.name)
    : settings.active_model;
  if (!model) throw new Error("No model installed. Open Model Centre and download one.");

  return runAction(await api.chatCompletion(model, messages, settings.ollama_host), model);
}

async function runAction(reply: string, model: string): Promise<AgentResult> {
  // harmless actions chosen by the model run straight away
  const action = reply.match(/^\s*(PLAY|SEARCH|OPEN):\s*(.+?)\s*$/m);
  if (action) {
    const [, kind, value] = action;
    const command = quickCommand(`${kind === "SEARCH" ? "google" : kind.toLowerCase()} ${value}`);
    if (command && !command.confirm) {
      if (command.play) await playSong(command.play);
      else await api.runPowershell(command.script!);
      return { reply: `${command.say}, sir.`, model };
    }
  }
  return { reply, model };
}
