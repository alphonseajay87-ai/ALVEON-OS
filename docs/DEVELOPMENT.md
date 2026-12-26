# ALVÉON OS — Development Guide

## Prerequisites

- Windows 10/11 64-bit (or use GitHub Actions for builds)
- Node.js 20+
- Rust stable (rustup)
- Visual Studio Build Tools with C++ workload
- WebView2 (usually pre-installed)

## Local Development

```bash
cd ALVEON-OS/frontend
npm install
cd ../src-tauri
cargo tauri dev
```

Or from frontend:

```bash
npm run tauri dev
```

(Requires `@tauri-apps/cli` available via npx or global install.)

## Project Layout

- `frontend/` — React + TypeScript UI
- `src-tauri/` — Rust backend, Tauri config, native commands
- `.github/workflows/` — Automated Windows installer builds
- `docs/` — User and developer documentation

## Implemented Features

| Feature | Status |
|---------|--------|
| App shell & navigation | Complete |
| Design system (midnight blue) | Complete |
| System monitoring (CPU/RAM/disk) | Complete |
| Ollama health check | Complete |
| Model list / pull / delete / select | Complete |
| Chat with local models | Complete |
| Conversation persistence | Complete |
| Settings persistence | Complete |
| Voice Centre UI + voice list | Complete (Piper synthesis next) |
| GitHub Actions NSIS/MSI | Complete |

## Next Steps for Contributors

1. Full Piper binary detection and WAV synthesis + playback (rodio/cpal)
2. Streaming chat tokens from Ollama
3. Sentence-level streaming TTS
4. First-launch setup wizard
5. Proper multi-size application icons
