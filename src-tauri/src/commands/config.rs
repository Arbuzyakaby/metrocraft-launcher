use serde::Serialize;
use serde_json::Value;
use std::fs;
use std::path::PathBuf;
use url::Url;

use super::system::default_minecraft_dir;

#[derive(Debug, Serialize)]
pub struct OpResult {
    pub ok: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub path: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
}

fn config_file_path() -> PathBuf {
    dirs::config_dir()
        .unwrap_or_else(|| PathBuf::from("."))
        .join("MetroCraft")
        .join("config.json")
}

#[tauri::command]
pub fn load_config() -> Option<Value> {
    let path = config_file_path();
    if !path.exists() {
        return None;
    }
    fs::read_to_string(path)
        .ok()
        .and_then(|raw| serde_json::from_str(&raw).ok())
}

#[tauri::command]
pub fn save_config(data: Value) -> OpResult {
    let path = config_file_path();
    if let Some(parent) = path.parent() {
        if let Err(e) = fs::create_dir_all(parent) {
            return OpResult {
                ok: false,
                path: None,
                error: Some(e.to_string()),
            };
        }
    }
    match serde_json::to_string_pretty(&data) {
        Ok(serialized) => {
            let tmp_path = path.with_extension("json.tmp");
            if let Err(e) = fs::write(&tmp_path, &serialized) {
                return OpResult {
                    ok: false,
                    path: None,
                    error: Some(e.to_string()),
                };
            }
            if let Err(e) = fs::rename(&tmp_path, &path) {
                let _ = fs::remove_file(&tmp_path);
                return OpResult {
                    ok: false,
                    path: None,
                    error: Some(e.to_string()),
                };
            }
            OpResult {
                ok: true,
                path: Some(path.to_string_lossy().to_string()),
                error: None,
            }
        }
        Err(e) => OpResult {
            ok: false,
            path: None,
            error: Some(e.to_string()),
        },
    }
}

#[tauri::command]
pub fn open_game_dir(dir_path: Option<String>) -> OpResult {
    let target = dir_path
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .map(PathBuf::from)
        .unwrap_or_else(default_minecraft_dir);

    if let Err(e) = fs::create_dir_all(&target) {
        return OpResult {
            ok: false,
            path: Some(target.to_string_lossy().to_string()),
            error: Some(e.to_string()),
        };
    }

    match open::that(&target) {
        Ok(()) => OpResult {
            ok: true,
            path: Some(target.to_string_lossy().to_string()),
            error: None,
        },
        Err(e) => OpResult {
            ok: false,
            path: Some(target.to_string_lossy().to_string()),
            error: Some(e.to_string()),
        },
    }
}

#[tauri::command]
pub fn open_external_url(url: String) -> OpResult {
    match Url::parse(&url) {
        Ok(parsed) if parsed.scheme() == "https" => match open::that(parsed.as_str()) {
            Ok(()) => OpResult {
                ok: true,
                path: None,
                error: None,
            },
            Err(e) => OpResult {
                ok: false,
                path: None,
                error: Some(e.to_string()),
            },
        },
        _ => OpResult {
            ok: false,
            path: None,
            error: Some("Разрешены только HTTPS ссылки.".to_string()),
        },
    }
}
