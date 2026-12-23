# ALVÉON OS — AI Setup Guide

## Overview

ALVÉON uses **Ollama** as its local AI runtime. Models are managed entirely through Ollama and are never bundled inside the ALVÉON installer.

## Installing Ollama

1. Download from [https://ollama.com/download](https://ollama.com/download).
2. Run the Windows installer.
3. Confirm Ollama is running (system tray).

### Windows Origin Compatibility

Because Tauri on Windows uses the origin `http://tauri.localhost`, you may need to allow it:

```powershell
[Environment]::SetEnvironmentVariable("OLLAMA_ORIGINS", "http://tauri.localhost,https://tauri.localhost,tauri://localhost", "User")
```

Then fully restart Ollama (log out/in or reboot may be required for the tray process to pick up the new variable).

ALVÉON primarily communicates with Ollama from the Rust side (reqwest), which avoids most origin issues.

## Recommended Models

| Model                    | Approx. Size | Notes                              |
|--------------------------|--------------|------------------------------------|
| `qwen2.5:3b-instruct`    | ~2 GB        | Good balance of quality & speed    |
| `qwen2.5:1.5b-instruct`  | ~1 GB        | Safer choice on lower-RAM machines |
| `phi3:mini`              | ~2.3 GB      | Strong alternative                 |

Always run a hardware assessment (available in future System Centre) before downloading large models.

## Pulling a Model Manually

```bash
ollama pull qwen2.5:3b-instruct
```

Once pulled, the model will appear in ALVÉON’s Model Centre (after Milestone 2).

## API Endpoint

Default: `http://localhost:11434`

This can be changed in Settings once the configuration UI is fully wired.