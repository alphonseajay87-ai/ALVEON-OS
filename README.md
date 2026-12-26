# ALVÉON OS

**Premium Personal AI Desktop Environment**

ALVÉON OS is a local-first, privacy-focused AI desktop application designed exclusively for Windows (Lenovo ThinkCentre and compatible systems). It combines a refined, futuristic interface with local AI inference (via Ollama) and natural offline text-to-speech.

![ALVÉON OS](assets/branding/alveon-banner.png)

## Features (Milestone Roadmap)

- **Command Centre** – Elegant home dashboard with live system status and AI presence visualization
- **AI Chat** – Streaming conversations with local models, markdown support, conversation history
- **Model Centre** – Manage, download and switch Ollama models
- **Voice Centre** – Local Piper TTS with English & French voices, playback controls
- **System Centre** – Real-time CPU, RAM, storage and runtime monitoring
- **Settings** – Persistent preferences, appearance and engine configuration

## Technology Stack

| Layer              | Technology                          |
|--------------------|-------------------------------------|
| Desktop Framework  | Tauri 2                             |
| Backend            | Rust                                |
| Frontend           | React 18 + TypeScript + Vite        |
| AI Runtime         | Ollama (local HTTP API)             |
| Initial Model      | Qwen 2.5 3B Instruct (or smaller)   |
| Text-to-Speech    | Piper (offline neural TTS)          |
| Database           | SQLite                              |
| Build & CI         | GitHub Actions (Windows runners)    |

## Prerequisites (Development)

- Windows 10/11 64-bit (or Windows runner for CI)
- Node.js 20+
- Rust (stable, via rustup)
- Visual Studio Build Tools (C++ workload)
- WebView2 Runtime (usually pre-installed on modern Windows)

## Quick Start (Development)

```bash
# Clone
git clone https://github.com/YOUR_USERNAME/ALVEON-OS.git
cd ALVEON-OS

# Install frontend dependencies
cd frontend
npm install

# Run in development mode
npm run tauri dev
```

## Building the Installer

The official way to obtain ALVÉON OS is through **GitHub Actions**:

1. Push to the `main` branch (or trigger `workflow_dispatch`)
2. Go to the **Actions** tab
3. Download the `windows-installer` artifact
4. Run the NSIS installer on the ThinkCentre

No manual compilation is required for end users.

## First Launch

On first run ALVÉON will:

1. Perform a hardware assessment
2. Detect whether Ollama is installed and running
3. Guide you through installing a suitable local model
4. Guide you through installing Piper voice models (EN + FR)
5. Verify audio output

Models and voice packs are **never** bundled in the installer and are only downloaded with explicit user consent.

## Documentation

- [Installation Guide](docs/INSTALLATION.md)
- [Architecture Overview](docs/ARCHITECTURE.md)
- [AI Setup](docs/AI_SETUP.md)
- [Voice Setup](docs/VOICE_SETUP.md)

## Privacy & Security

- All AI inference runs locally via Ollama
- No conversation data leaves the machine
- Localhost-only communication by default
- No hardcoded API keys
- Strict Tauri capability model

## License

MIT License – see [LICENSE](LICENSE)

---

**ALVÉON OS** — Built for the ThinkCentre. Powered by local intelligence.