use serde::Serialize;

#[derive(Serialize)]
pub struct AppInfo {
    pub name: String,
    pub version: String,
}

#[tauri::command]
pub fn greet(name: &str) -> String {
    format!("Hello, {}! Welcome to ALVÉON OS.", name)
}

#[tauri::command]
pub fn get_app_version() -> AppInfo {
    AppInfo {
        name: "ALVÉON OS".into(),
        version: env!("CARGO_PKG_VERSION").into(),
    }
}