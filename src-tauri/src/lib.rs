use tauri::Manager;

mod ai;
mod commands;
mod db;
mod system;
mod voice;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    env_logger::init();

    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_process::init())
        .setup(|app| {
            let db = db::Database::new(app.handle())?;
            app.manage(db);

            #[cfg(debug_assertions)]
            {
                if let Some(window) = app.get_webview_window("main") {
                    window.open_devtools();
                }
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            // Core
            commands::greet,
            commands::get_app_version,
            // System
            system::get_system_stats,
            system::check_ollama_status,
            system::control::run_powershell,
            system::control::youtube_play,
            // AI / Ollama
            ai::list_models,
            ai::chat_completion,
            ai::pull_model,
            ai::delete_model,
            ai::online::api_status,
            ai::online::api_save,
            ai::online::api_clear,
            ai::online::api_chat,
            // Database
            db::get_settings,
            db::save_settings,
            db::list_conversations,
            db::get_conversation,
            db::save_conversation,
            db::delete_conversation,
            db::clear_all_conversations,
            // Voice
            voice::listen,
        ])
        .run(tauri::generate_context!())
        .expect("error while running ALVÉON OS");
}
