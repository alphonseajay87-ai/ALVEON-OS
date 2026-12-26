//! Optional online model (any OpenAI-compatible API).
//! The key lives in Windows Credential Manager and is never sent back to the interface.

use super::ChatMessage;
use serde::{Deserialize, Serialize};
use std::time::Duration;

#[derive(Serialize, Deserialize, Default)]
struct Config {
    base_url: String,
    model: String,
    key: String,
    enabled: bool,
}

#[derive(Serialize)]
pub struct ApiStatus {
    base_url: String,
    model: String,
    has_key: bool,
    enabled: bool,
}

fn entry() -> Result<keyring::Entry, String> {
    keyring::Entry::new("ALVEON OS", "online-ai").map_err(|e| e.to_string())
}

fn load() -> Config {
    entry()
        .ok()
        .and_then(|e| e.get_password().ok())
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or_default()
}

#[tauri::command]
pub fn api_status() -> ApiStatus {
    let c = load();
    ApiStatus { has_key: !c.key.is_empty(), base_url: c.base_url, model: c.model, enabled: c.enabled }
}

#[tauri::command]
pub fn api_save(base_url: String, model: String, key: String, enabled: bool) -> Result<(), String> {
    let old = load();
    let base_url = base_url.trim().trim_end_matches('/').to_string();
    if !base_url.starts_with("https://") {
        return Err("The address must start with https://".into());
    }
    let key = match key.trim() {
        // a stored key is only reused for the same address
        "" if base_url == old.base_url => old.key,
        "" => return Err("Enter the API key for this address.".into()),
        k => k.to_string(),
    };
    if model.trim().is_empty() {
        return Err("Enter a model name.".into());
    }
    let config = Config { base_url, model: model.trim().to_string(), key, enabled };
    let json = serde_json::to_string(&config).map_err(|e| e.to_string())?;
    entry()?.set_password(&json).map_err(|e| format!("Could not save the key: {}", e))
}

#[tauri::command]
pub fn api_clear() -> Result<(), String> {
    match entry()?.delete_credential() {
        Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
        Err(e) => Err(e.to_string()),
    }
}

#[tauri::command]
pub async fn api_chat(messages: Vec<ChatMessage>) -> Result<String, String> {
    let c = load();
    if c.key.is_empty() {
        return Err("No API key saved.".into());
    }
    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(120))
        .build()
        .map_err(|e| e.to_string())?;
    let resp = client
        .post(format!("{}/chat/completions", c.base_url))
        .bearer_auth(&c.key)
        .json(&serde_json::json!({ "model": c.model, "messages": messages }))
        .send()
        .await
        .map_err(|e| format!("Online AI unreachable: {}", e))?;
    let status = resp.status();
    let text = resp.text().await.map_err(|e| e.to_string())?;
    if !status.is_success() {
        return Err(format!("Online AI error {}: {}", status, text.chars().take(300).collect::<String>()));
    }
    serde_json::from_str::<serde_json::Value>(&text)
        .ok()
        .and_then(|v| v["choices"][0]["message"]["content"].as_str().map(String::from))
        .ok_or_else(|| "The online AI sent an unreadable reply.".into())
}
