use std::time::Duration;
use tokio::process::Command;

async fn powershell(script: &str, secs: u64) -> Result<String, String> {
    let full = format!("[Console]::OutputEncoding=[Text.Encoding]::UTF8; $ErrorActionPreference='Stop'; {}", script);
    let mut cmd = Command::new("powershell");
    cmd.args(["-NoProfile", "-NonInteractive", "-Command", &full]).kill_on_drop(true);
    #[cfg(windows)]
    cmd.creation_flags(0x0800_0000); // no console window
    let out = tokio::time::timeout(Duration::from_secs(secs), cmd.output())
        .await
        .map_err(|_| "Command timed out".to_string())?
        .map_err(|e| e.to_string())?;
    let text = |b: &[u8]| String::from_utf8_lossy(b).trim().to_string();
    if out.status.success() { Ok(text(&out.stdout)) } else { Err(text(&out.stderr)) }
}

#[tauri::command]
pub async fn run_powershell(script: String) -> Result<String, String> {
    powershell(&script, 120).await
}

/// Finds the first YouTube result and opens it in the default browser (the user's own account).
#[tauri::command]
pub async fn youtube_play(query: String) -> Result<(), String> {
    let search = reqwest::Url::parse_with_params("https://www.youtube.com/results", &[("search_query", &query)])
        .map_err(|e| e.to_string())?;
    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(10))
        .user_agent("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")
        .build()
        .map_err(|e| e.to_string())?;
    // the cookie skips the European consent page
    let html = match client.get(search.clone()).header("Cookie", "SOCS=CAI").send().await {
        Ok(r) => r.text().await.unwrap_or_default(),
        Err(_) => String::new(),
    };
    let url = match first_video_id(&html) {
        Some(id) => format!("https://www.youtube.com/watch?v={}", id),
        None => search.to_string(),
    };
    powershell(&format!("Start-Process '{}'", url), 20).await.map(|_| ())
}

fn first_video_id(html: &str) -> Option<&str> {
    let marker = "\"videoRenderer\":{\"videoId\":\"";
    let start = html.find(marker)? + marker.len();
    let id = html.get(start..start + 11)?;
    id.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_').then_some(id)
}
