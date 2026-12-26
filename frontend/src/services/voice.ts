import { useSyncExternalStore } from "react";
import { api, isTauri } from "./tauri";

// Speech output uses the Windows voices built into WebView2 (offline ones only).
// Speech input uses the Windows offline recogniser through the Rust `listen` command.

export type VoiceState = "idle" | "listening" | "speaking";

let state: VoiceState = "idle";
const listeners = new Set<() => void>();
function setState(next: VoiceState) {
  state = next;
  listeners.forEach((l) => l());
}

export function useVoiceState() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state
  );
}

export function localVoices(): SpeechSynthesisVoice[] {
  return window.speechSynthesis?.getVoices().filter((v) => v.localService) ?? [];
}

/** Voices load asynchronously the first time. */
function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  const ready = localVoices();
  if (ready.length || !window.speechSynthesis) return Promise.resolve(ready);
  return new Promise((resolve) => {
    const done = () => resolve(localVoices());
    window.speechSynthesis.addEventListener("voiceschanged", done, { once: true });
    setTimeout(done, 1500);
  });
}

function plainText(markdown: string) {
  return markdown
    .replace(/(```|~~~)[\s\S]*?\1/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*_#`>|~]/g, "")
    .trim();
}

export function defaultVoice(voices: SpeechSynthesisVoice[]) {
  return voices.find((v) => /george|ryan|en-GB/i.test(v.name + v.lang)) ?? voices[0];
}

let run = 0;

export function stopSpeaking() {
  run++;
  window.speechSynthesis?.cancel();
  if (state === "speaking") setState("idle");
}

export async function speak(text: string) {
  stopSpeaking();
  const mine = run;
  const [voices, settings] = await Promise.all([
    loadVoices(),
    isTauri() ? api.getSettings() : Promise.resolve(null),
  ]);
  const clean = plainText(text);
  // no offline voice: stay silent rather than use an online one
  if (mine !== run || !clean || !voices.length) return;

  const voice = voices.find((v) => v.voiceURI === settings?.voice_id) ?? defaultVoice(voices);
  const parts = clean.match(/[^.!?\n]+[.!?]*/g) ?? [clean];
  setState("speaking");
  parts.forEach((part, i) => {
    const u = new SpeechSynthesisUtterance(part);
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = settings?.speaking_rate ?? 1;
    u.volume = settings?.volume ?? 1;
    if (i === parts.length - 1) {
      u.onend = u.onerror = () => {
        if (mine === run) setState("idle");
      };
    }
    window.speechSynthesis.speak(u);
  });
}

/** Records one sentence. Language follows the selected voice. */
export async function listen(): Promise<string> {
  if (state === "listening") return "";
  stopSpeaking();
  setState("listening");
  try {
    const [voices, settings] = await Promise.all([loadVoices(), api.getSettings()]);
    const voice = voices.find((v) => v.voiceURI === settings.voice_id) ?? defaultVoice(voices);
    return await api.listen(voice?.lang ?? "en-US");
  } finally {
    setState("idle");
  }
}
