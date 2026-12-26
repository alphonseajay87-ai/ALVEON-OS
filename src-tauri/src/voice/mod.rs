use std::process::Command;

// One-shot dictation with the offline recogniser built into Windows (System.Speech).
// The language is passed through an environment variable, never pasted into the script.
const SCRIPT: &str = r#"
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type -AssemblyName System.Speech
$all = [System.Speech.Recognition.SpeechRecognitionEngine]::InstalledRecognizers()
$info = $all | Where-Object { $_.Culture.Name -eq $env:ALVEON_LANG } | Select-Object -First 1
if (-not $info) { $info = $all | Where-Object { $_.Culture.TwoLetterISOLanguageName -eq $env:ALVEON_LANG.Split('-')[0] } | Select-Object -First 1 }
if (-not $info) { exit 2 }
$engine = New-Object System.Speech.Recognition.SpeechRecognitionEngine($info)
$engine.LoadGrammar((New-Object System.Speech.Recognition.DictationGrammar))
$engine.SetInputToDefaultAudioDevice()
$engine.EndSilenceTimeout = [TimeSpan]::FromSeconds(1.2)
$result = $engine.Recognize([TimeSpan]::FromSeconds(8))
if ($result) { $result.Text }
"#;

fn recognise(lang: String) -> Result<String, String> {
    let mut cmd = Command::new("powershell");
    cmd.args(["-NoProfile", "-NonInteractive", "-Command", SCRIPT])
        .env("ALVEON_LANG", &lang);

    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x0800_0000); // no console window
    }

    let out = cmd
        .output()
        .map_err(|e| format!("Cannot start voice input: {}", e))?;

    match out.status.code() {
        Some(0) => Ok(String::from_utf8_lossy(&out.stdout).trim().to_string()),
        Some(2) => Err(format!(
            "Windows speech recognition for {} is not installed. Add it in Settings > Time & language.",
            lang
        )),
        _ => Err("Voice input failed. Check that a microphone is connected and allowed.".into()),
    }
}

#[tauri::command]
pub async fn listen(lang: String) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || recognise(lang))
        .await
        .map_err(|e| e.to_string())?
}
