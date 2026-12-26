use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;
use tauri::Manager;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Conversation {
    pub id: String,
    pub title: String,
    pub created_at: String,
    pub updated_at: String,
    pub messages: Vec<DbMessage>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct DbMessage {
    pub id: String,
    pub role: String,
    pub content: String,
    pub timestamp: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct AppSettings {
    pub active_model: String,
    pub ollama_host: String,
    pub auto_speak: bool,
    pub voice_id: String,
    pub speaking_rate: f32,
    pub volume: f32,
    pub reduce_motion: bool,
    pub show_system_stats: bool,
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            active_model: String::new(),
            ollama_host: "http://localhost:11434".into(),
            auto_speak: true,
            voice_id: String::new(),
            speaking_rate: 1.0,
            volume: 0.8,
            reduce_motion: false,
            show_system_stats: true,
        }
    }
}

#[derive(Debug, Serialize, Deserialize, Default)]
struct Store {
    conversations: Vec<Conversation>,
    settings: AppSettings,
}

pub struct Database {
    path: PathBuf,
    data: Mutex<Store>,
}

impl Database {
    pub fn new(app: &tauri::AppHandle) -> Result<Self, String> {
        let dir = app
            .path()
            .app_data_dir()
            .map_err(|e| format!("Cannot resolve app data dir: {}", e))?;

        fs::create_dir_all(&dir).map_err(|e| format!("Cannot create data dir: {}", e))?;

        let path = dir.join("alveon_data.json");

        let data = if path.exists() {
            let content =
                fs::read_to_string(&path).map_err(|e| format!("Failed to read store: {}", e))?;
            serde_json::from_str(&content).unwrap_or_default()
        } else {
            Store::default()
        };

        Ok(Self {
            path,
            data: Mutex::new(data),
        })
    }

    fn save(&self, store: &Store) -> Result<(), String> {
        let json = serde_json::to_string_pretty(store)
            .map_err(|e| format!("Serialize error: {}", e))?;
        fs::write(&self.path, json).map_err(|e| format!("Write error: {}", e))
    }
}

#[tauri::command]
pub fn get_settings(db: tauri::State<'_, Database>) -> Result<AppSettings, String> {
    let store = db.data.lock().map_err(|e| e.to_string())?;
    Ok(store.settings.clone())
}

#[tauri::command]
pub fn save_settings(
    settings: AppSettings,
    db: tauri::State<'_, Database>,
) -> Result<(), String> {
    let mut store = db.data.lock().map_err(|e| e.to_string())?;
    store.settings = settings;
    db.save(&store)
}

#[tauri::command]
pub fn list_conversations(db: tauri::State<'_, Database>) -> Result<Vec<Conversation>, String> {
    let store = db.data.lock().map_err(|e| e.to_string())?;
    let mut convos = store.conversations.clone();
    convos.sort_by(|a, b| b.updated_at.cmp(&a.updated_at));
    Ok(convos)
}

#[tauri::command]
pub fn get_conversation(
    id: String,
    db: tauri::State<'_, Database>,
) -> Result<Option<Conversation>, String> {
    let store = db.data.lock().map_err(|e| e.to_string())?;
    Ok(store.conversations.iter().find(|c| c.id == id).cloned())
}

#[tauri::command]
pub fn save_conversation(
    conversation: Conversation,
    db: tauri::State<'_, Database>,
) -> Result<(), String> {
    let mut store = db.data.lock().map_err(|e| e.to_string())?;
    if let Some(existing) = store.conversations.iter_mut().find(|c| c.id == conversation.id) {
        *existing = conversation;
    } else {
        store.conversations.push(conversation);
    }
    db.save(&store)
}

#[tauri::command]
pub fn delete_conversation(id: String, db: tauri::State<'_, Database>) -> Result<(), String> {
    let mut store = db.data.lock().map_err(|e| e.to_string())?;
    store.conversations.retain(|c| c.id != id);
    db.save(&store)
}

#[tauri::command]
pub fn clear_all_conversations(db: tauri::State<'_, Database>) -> Result<(), String> {
    let mut store = db.data.lock().map_err(|e| e.to_string())?;
    store.conversations.clear();
    db.save(&store)
}
