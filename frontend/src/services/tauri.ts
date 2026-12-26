import { invoke } from "@tauri-apps/api/core";

// === Types mirrored from Rust ===

export interface SystemStats {
  cpu_usage: number;
  ram_used_mb: number;
  ram_total_mb: number;
  storage_used_gb: number;
  storage_total_gb: number;
  os_name: string;
  os_version: string;
  hostname: string;
}

export interface OllamaStatus {
  available: boolean;
  version: string | null;
  error: string | null;
}

export interface ModelInfo {
  name: string;
  size: number;
  digest?: string;
  modified_at?: string;
  details?: {
    parameter_size?: string;
    quantization_level?: string;
    family?: string;
  };
}

export interface ChatMessage {
  role: string;
  content: string;
}

export interface AppSettings {
  active_model: string;
  ollama_host: string;
  auto_speak: boolean;
  voice_id: string;
  speaking_rate: number;
  volume: number;
  reduce_motion: boolean;
  show_system_stats: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
  messages: {
    id: string;
    role: string;
    content: string;
    timestamp: string;
  }[];
}

export interface AppInfo {
  name: string;
  version: string;
}

// === API wrappers ===

export const api = {
  runPowershell: (script: string) => invoke<string>("run_powershell", { script }),
  listen: (lang: string) => invoke<string>("listen", { lang }),

  getAppVersion: () => invoke<AppInfo>("get_app_version"),

  getSystemStats: () => invoke<SystemStats>("get_system_stats"),

  checkOllamaStatus: () => invoke<OllamaStatus>("check_ollama_status"),

  listModels: (host?: string) =>
    invoke<ModelInfo[]>("list_models", { host: host ?? null }),

  chatCompletion: (model: string, messages: ChatMessage[], host?: string) =>
    invoke<string>("chat_completion", {
      model,
      messages,
      host: host ?? null,
    }),

  pullModel: (model: string, host?: string) =>
    invoke<string>("pull_model", { model, host: host ?? null }),

  deleteModel: (model: string, host?: string) =>
    invoke<string>("delete_model", { model, host: host ?? null }),

  getSettings: () => invoke<AppSettings>("get_settings"),

  saveSettings: (settings: AppSettings) =>
    invoke<void>("save_settings", { settings }),

  listConversations: () => invoke<Conversation[]>("list_conversations"),

  getConversation: (id: string) =>
    invoke<Conversation | null>("get_conversation", { id }),

  saveConversation: (conversation: Conversation) =>
    invoke<void>("save_conversation", { conversation }),

  deleteConversation: (id: string) =>
    invoke<void>("delete_conversation", { id }),

  clearAllConversations: () => invoke<void>("clear_all_conversations"),
};

/** Helper to detect if we are running inside Tauri */
export function isTauri(): boolean {
  return typeof window !== "undefined" && !!(window as any).__TAURI_INTERNALS__;
}
