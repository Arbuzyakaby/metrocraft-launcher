pub mod commands;

use commands::{config, minecraft, modrinth, news, system};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            system::get_system_info,
            system::get_live_telemetry,
            system::detect_java_installations,
            config::load_config,
            config::save_config,
            config::open_game_dir,
            config::open_external_url,
            minecraft::scan_instances,
            minecraft::get_mojang_manifest,
            minecraft::get_fabric_loaders,
            minecraft::get_fabric_games,
            minecraft::install_fabric_profile,
            minecraft::ping_minecraft_server,
            minecraft::launch_minecraft,
            modrinth::search_modrinth,
            modrinth::install_modrinth_project,
            news::get_wiki_news_html,
        ])
        .run(tauri::generate_context!())
        .expect("error while running MetroCraft Launcher");
}
