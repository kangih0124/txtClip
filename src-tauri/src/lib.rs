use tauri::Manager;
use tauri::image::Image;
use tauri_plugin_autostart::MacosLauncher;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_sql::Builder::new().build())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_autostart::init(
            MacosLauncher::LaunchAgent,
            None,
        ))
        .setup(|app| {
            let main_window = app.get_webview_window("main")
                .expect("main window not found");
            let icon_bytes = include_bytes!("../icons/icon_64.png");
            let icon = Image::from_bytes(icon_bytes)
                .expect("failed to decode icon");
            main_window.set_icon(icon)
                .expect("failed to set window icon");
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
