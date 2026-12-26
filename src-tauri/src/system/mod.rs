pub mod control;

use serde::Serialize;
use sysinfo::System;

#[derive(Serialize)]
pub struct SystemStats {
    pub cpu_usage: f32,
    pub ram_used_mb: u64,
    pub ram_total_mb: u64,
    pub storage_used_gb: f64,
    pub storage_total_gb: f64,
    pub os_name: String,
    pub os_version: String,
    pub hostname: String,
}

#[derive(Serialize)]
pub struct OllamaStatus {
    pub available: bool,
    pub version: Option<String>,
    pub error: Option<String>,
}

#[tauri::command]
pub fn get_system_stats() -> SystemStats {
    let mut sys = System::new_all();
    sys.refresh_all();

    // Give CPU time to calculate usage
    std::thread::sleep(std::time::Duration::from_millis(200));
    sys.refresh_cpu_usage();

    let cpu_usage = sys.global_cpu_usage();
    let ram_used_mb = sys.used_memory() / 1024 / 1024;
    let ram_total_mb = sys.total_memory() / 1024 / 1024;

    // Disk info (first disk as approximation)
    let disks = sysinfo::Disks::new_with_refreshed_list();
    let (storage_used_gb, storage_total_gb) = disks
        .list()
        .first()
        .map(|d| {
            let total = d.total_space() as f64 / 1_073_741_824.0;
            let available = d.available_space() as f64 / 1_073_741_824.0;
            (total - available, total)
        })
        .unwrap_or((0.0, 0.0));

    SystemStats {
        cpu_usage,
        ram_used_mb,
        ram_total_mb,
        storage_used_gb,
        storage_total_gb,
        os_name: System::name().unwrap_or_else(|| "Unknown".into()),
        os_version: System::os_version().unwrap_or_else(|| "Unknown".into()),
        hostname: System::host_name().unwrap_or_else(|| "Unknown".into()),
    }
}

#[tauri::command]
pub async fn check_ollama_status() -> OllamaStatus {
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(3))
        .build()
        .unwrap_or_default();

    match client.get("http://localhost:11434/api/version").send().await {
        Ok(resp) if resp.status().is_success() => {
            let version = resp
                .json::<serde_json::Value>()
                .await
                .ok()
                .and_then(|v| v.get("version").and_then(|v| v.as_str()).map(String::from));

            OllamaStatus {
                available: true,
                version,
                error: None,
            }
        }
        Ok(resp) => OllamaStatus {
            available: false,
            version: None,
            error: Some(format!("HTTP {}", resp.status())),
        },
        Err(e) => OllamaStatus {
            available: false,
            version: None,
            error: Some(e.to_string()),
        },
    }
}