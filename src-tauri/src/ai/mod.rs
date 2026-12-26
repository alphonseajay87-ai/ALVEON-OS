pub mod online;

use serde::{Deserialize, Serialize};
use std::time::Duration;

const DEFAULT_OLLAMA_HOST: &str = "http://localhost:11434";

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct ModelInfo {
    pub name: String,
    pub size: u64,
    pub digest: Option<String>,
    pub modified_at: Option<String>,
    pub details: Option<ModelDetails>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct ModelDetails {
    pub parameter_size: Option<String>,
    pub quantization_level: Option<String>,
    pub family: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct ChatMessage {
    pub role: String,
    pub content: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ChatRequest {
    pub model: String,
    pub messages: Vec<ChatMessage>,
    pub stream: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub options: Option<ChatOptions>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ChatOptions {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub temperature: Option<f32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub num_predict: Option<i32>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ChatResponse {
    pub model: String,
    pub message: ChatMessage,
    pub done: bool,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct TagsResponse {
    pub models: Vec<OllamaModelTag>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct OllamaModelTag {
    pub name: String,
    pub size: u64,
    pub digest: String,
    pub modified_at: String,
    pub details: Option<ModelDetails>,
}

fn client() -> reqwest::Client {
    reqwest::Client::builder()
        .timeout(Duration::from_secs(120))
        .connect_timeout(Duration::from_secs(5))
        .build()
        .unwrap_or_default()
}

#[tauri::command]
pub async fn list_models(host: Option<String>) -> Result<Vec<ModelInfo>, String> {
    let base = host.unwrap_or_else(|| DEFAULT_OLLAMA_HOST.to_string());
    let url = format!("{}/api/tags", base.trim_end_matches('/'));

    let resp = client()
        .get(&url)
        .send()
        .await
        .map_err(|e| format!("Failed to reach Ollama: {}", e))?;

    if !resp.status().is_success() {
        return Err(format!("Ollama returned HTTP {}", resp.status()));
    }

    let tags: TagsResponse = resp
        .json()
        .await
        .map_err(|e| format!("Failed to parse models: {}", e))?;

    Ok(tags
        .models
        .into_iter()
        .map(|m| ModelInfo {
            name: m.name,
            size: m.size,
            digest: Some(m.digest),
            modified_at: Some(m.modified_at),
            details: m.details,
        })
        .collect())
}

#[tauri::command]
pub async fn chat_completion(
    model: String,
    messages: Vec<ChatMessage>,
    host: Option<String>,
) -> Result<String, String> {
    let base = host.unwrap_or_else(|| DEFAULT_OLLAMA_HOST.to_string());
    let url = format!("{}/api/chat", base.trim_end_matches('/'));

    let body = ChatRequest {
        model,
        messages,
        stream: false,
        options: Some(ChatOptions {
            temperature: Some(0.7),
            num_predict: Some(2048),
        }),
    };

    let resp = client()
        .post(&url)
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("Chat request failed: {}", e))?;

    if !resp.status().is_success() {
        let status = resp.status();
        let text = resp.text().await.unwrap_or_default();
        return Err(format!("Ollama error {}: {}", status, text));
    }

    let chat: ChatResponse = resp
        .json()
        .await
        .map_err(|e| format!("Failed to parse response: {}", e))?;

    Ok(chat.message.content)
}

#[tauri::command]
pub async fn pull_model(model: String, host: Option<String>) -> Result<String, String> {
    let base = host.unwrap_or_else(|| DEFAULT_OLLAMA_HOST.to_string());
    let url = format!("{}/api/pull", base.trim_end_matches('/'));

    let body = serde_json::json!({
        "name": model,
        "stream": false
    });

    let resp = client()
        .post(&url)
        .json(&body)
        .timeout(Duration::from_secs(600))
        .send()
        .await
        .map_err(|e| format!("Pull request failed: {}", e))?;

    if !resp.status().is_success() {
        let status = resp.status();
        let text = resp.text().await.unwrap_or_default();
        return Err(format!("Pull failed {}: {}", status, text));
    }

    Ok(format!("Model '{}' pulled successfully", model))
}

#[tauri::command]
pub async fn delete_model(model: String, host: Option<String>) -> Result<String, String> {
    let base = host.unwrap_or_else(|| DEFAULT_OLLAMA_HOST.to_string());
    let url = format!("{}/api/delete", base.trim_end_matches('/'));

    let body = serde_json::json!({ "name": model });

    let resp = client()
        .delete(&url)
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("Delete request failed: {}", e))?;

    if !resp.status().is_success() {
        return Err(format!("Delete failed: HTTP {}", resp.status()));
    }

    Ok(format!("Model '{}' deleted", model))
}
