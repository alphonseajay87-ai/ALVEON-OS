# ALVÉON OS — Installation Guide

## For End Users (ThinkCentre)

### 1. Obtain the Installer

1. Open the GitHub repository.
2. Navigate to the **Actions** tab.
3. Select the latest successful **Windows Build** workflow run.
4. Download the artifact named `windows-installer-nsis` (or MSI).
5. Extract the downloaded archive if necessary.

### 2. Install ALVÉON OS

1. Run the `.exe` (NSIS) installer.
2. Follow the on-screen prompts.
3. The application installs for the current user by default (no administrator rights required for the app itself).

### 3. Install Ollama (Required for AI)

ALVÉON does **not** bundle AI models or the Ollama runtime.

1. Download Ollama for Windows from [https://ollama.com/download](https://ollama.com/download).
2. Install and ensure Ollama is running (system tray icon).
3. Optional but recommended: set the environment variable for Tauri compatibility:

   ```
   OLLAMA_ORIGINS=http://tauri.localhost,https://tauri.localhost,tauri://localhost
   ```

   Then restart Ollama.

### 4. First Launch

1. Launch **ALVÉON OS** from the Start Menu or desktop shortcut.
2. The application will check for Ollama and available models.
3. Follow the on-screen guidance to download a suitable model (e.g. `qwen2.5:3b` or a smaller alternative).
4. Configure voice models when the Voice Centre becomes available.

### System Requirements

- Windows 10 22H2 or Windows 11 (64-bit)
- Minimum 8 GB RAM recommended (16 GB preferred for comfortable 3B model usage)
- Several GB of free disk space for models and voice packs
- Internet connection only required for initial model/voice downloads

## For Developers

See the main [README.md](../README.md) for development setup.