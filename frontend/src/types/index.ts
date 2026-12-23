// === Core Types for ALVÉON OS ===

export type AIStatus =
  | "idle"
  | "thinking"
  | "generating"
  | "speaking"
  | "listening"
  | "disconnected";

export type ConnectionStatus = "online" | "offline" | "checking" | "error";

export interface SystemStats {
  cpuUsage: number;       // 0-100
  ramUsedMb: number;
  ramTotalMb: number;
  storageUsedGb: number;
  storageTotalGb: number;
  gpuName?: string;
  gpuUsage?: number;
}

export interface ModelInfo {
  name: string;
  size: string;
  digest?: string;
  modifiedAt?: string;
  isActive: boolean;
}

export interface VoiceInfo {
  id: string;
  name: string;
  language: string;
  quality: "low" | "medium" | "high";
  sampleRate?: number;
}

export interface ConversationMeta {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
}

export interface Message {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: string;
  isStreaming?: boolean;
}

export interface AppSettings {
  theme: "dark"; // currently only dark
  autoSpeak: boolean;
  voiceId: string;
  speakingRate: number;   // 0.5 – 2.0
  volume: number;         // 0 – 1
  activeModel: string;
  ollamaHost: string;
  showSystemStats: boolean;
  reduceMotion: boolean;
}

export interface AppState {
  aiStatus: AIStatus;
  ollamaStatus: ConnectionStatus;
  voiceStatus: ConnectionStatus;
  activeModel: string | null;
  systemStats: SystemStats | null;
  settings: AppSettings;
}