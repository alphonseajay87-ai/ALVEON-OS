# ALVÉON OS — Architecture Overview

## High-Level Design

ALVÉON OS is a **local-first** desktop application built with:

- **Tauri 2** (Rust backend + system WebView)
- **React 18 + TypeScript** frontend
- **Ollama** as the AI inference engine
- **Piper** as the offline TTS engine
- **SQLite** for conversation and settings persistence

## Process Boundaries

```
┌─────────────────────────────────────────────────────┐
│                   ALVÉON OS Window                  │
│  ┌─────────────────┐    ┌────────────────────────┐  │
│  │  React Frontend │◄──►│   Rust / Tauri Core    │  │
│  │  (UI + State)   │    │  (Commands, System)    │  │
│  └─────────────────┘    └───────────┬────────────┘  │
└─────────────────────────────────────┼───────────────┘
                                      │
                    ┌─────────────────┼─────────────────┐
                    ▼                 ▼                 ▼
              ┌──────────┐     ┌──────────┐     ┌────────────┐
              │  Ollama  │     │  Piper   │     │  SQLite    │
              │ (localhost)│   │  (local) │     │  (local)   │
              └──────────┘     └──────────┘     └────────────┘
```

## Key Principles

1. **No cloud AI by default** — All inference happens on the ThinkCentre.
2. **Rust owns external process communication** — Frontend never talks directly to Ollama over the browser origin when possible.
3. **Modular engines** — AI provider and Voice provider interfaces allow future substitution.
4. **Minimal privilege** — Strict Tauri capabilities; no arbitrary shell execution of AI-generated commands.
5. **User consent for large downloads** — Models and voice packs are never auto-downloaded.

## Milestone Status

| Milestone | Status        | Description                          |
|-----------|---------------|--------------------------------------|
| 1         | In Progress   | Foundation, UI shell, CI installer   |
| 2         | Planned       | Ollama integration + chat            |
| 3         | Planned       | Piper TTS + Voice Centre             |
| 4         | Planned       | System monitoring                    |
| 5         | Planned       | SQLite persistence                   |
| 6         | Planned       | Optimization & hardening             |
| 7         | Planned       | Release polish                       |

## Frontend Structure

- `pages/` — Top-level views (Home, Chat, Models, Voice, System, Settings)
- `components/` — Reusable UI (layout, AI presence orb, cards, etc.)
- `services/` — Future API clients
- `styles/` — Design system (CSS variables + global styles)
- `types/` — Shared TypeScript interfaces

## Backend Structure

- `commands/` — Tauri command handlers exposed to the frontend
- `system/` — Hardware monitoring and Ollama health checks
- `ai/` — (Milestone 2) Ollama client
- `voice/` — (Milestone 3) Piper integration
- `db/` — (Milestone 5) SQLite layer

## Security Notes

- CSP restricts network access to localhost Ollama only.
- Capabilities file explicitly lists allowed permissions.
- No secrets are stored in the repository or binary.