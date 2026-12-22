use futures_util::StreamExt;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::time::Duration;
use tauri::{AppHandle, Emitter};

use super::minecraft::is_safe_segment;
use super::system::default_minecraft_dir;

const USER_AGENT: &str = "MetroCraftLauncher/2.0.0 (Rust; contact@metrocraft.local)";

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ModrinthSearchParams {
    pub query: Option<String>,
    pub project_type: Option<String>,
    pub loader: Option<String>,
    pub limit: Option<u32>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ModrinthInstallPayload {
    pub project_id: String,
    pub project_type: Option<String>,
    pub loader: Option<String>,
    pub game_dir: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ModrinthInstallResult {
    pub ok: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub file_name: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub version_number: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub path: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DownloadProgressEvent {
    pub project_id: String,
    pub file_name: String,
    pub downloaded_bytes: u64,
    pub total_bytes: u64,
    pub percent: u8,
}

#[tauri::command]
pub async fn search_modrinth(params: ModrinthSearchParams) -> Result<Value, String> {
    let project_type = params.project_type.unwrap_or_else(|| "mod".to_string());
    let mut facets: Vec<Vec<String>> = vec![vec![format!("project_type:{project_type}")]];
    if let Some(loader) = params.loader.filter(|l| !l.trim().is_empty()) {
        if project_type == "mod" {
            facets.push(vec![format!("categories:{loader}")]);
        }
    }

    let limit = params.limit.unwrap_or(18).clamp(1, 30);
    let mut url = reqwest::Url::parse("https://api.modrinth.com/v2/search")
        .map_err(|e| e.to_string())?;

    {
        let mut qp = url.query_pairs_mut();
        if let Some(q) = params.query.map(|s| s.trim().to_string()).filter(|s| !s.is_empty()) {
            qp.append_pair("query", &q);
        }
        qp.append_pair("facets", &json!(facets).to_string());
        qp.append_pair("limit", &limit.to_string());
    }

    let client = reqwest::Client::builder()
        .user_agent(USER_AGENT)
        .timeout(Duration::from_secs(10))
        .build()
        .map_err(|e| e.to_string())?;

    let res = client.get(url).send().await.map_err(|e| e.to_string())?;
    if !res.status().is_success() {
        return Err(format!("Modrinth HTTP {}", res.status()));
    }
    res.json::<Value>().await.map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn install_modrinth_project(
    app: AppHandle,
    payload: ModrinthInstallPayload,
) -> ModrinthInstallResult {
    if !is_safe_segment(&payload.project_id) {
        return ModrinthInstallResult {
            ok: false,
            file_name: None,
            version_number: None,
            path: None,
            error: Some("Некорректный ID проекта Modrinth.".to_string()),
        };
    }

    let project_type = payload.project_type.unwrap_or_else(|| "mod".to_string());
    let client = match reqwest::Client::builder()
        .user_agent(USER_AGENT)
        .timeout(Duration::from_secs(30))
        .build()
    {
        Ok(c) => c,
        Err(e) => {
            return ModrinthInstallResult {
                ok: false,
                file_name: None,
                version_number: None,
                path: None,
                error: Some(e.to_string()),
            }
        }
    };

    let base_ver_url = format!(
        "https://api.modrinth.com/v2/project/{}/version",
        payload.project_id
    );
    let mut ver_url = match reqwest::Url::parse(&base_ver_url) {
        Ok(u) => u,
        Err(e) => {
            return ModrinthInstallResult {
                ok: false,
                file_name: None,
                version_number: None,
                path: None,
                error: Some(e.to_string()),
            }
        }
    };

    if project_type == "mod" {
        if let Some(ref loader) = payload.loader {
            if !loader.trim().is_empty() {
                ver_url
                    .query_pairs_mut()
                    .append_pair("loaders", &json!([loader]).to_string());
            }
        }
    }

    let mut versions: Vec<Value> = match client.get(ver_url).send().await {
        Ok(r) if r.status().is_success() => r.json::<Vec<Value>>().await.unwrap_or_default(),
        Ok(r) => {
            return ModrinthInstallResult {
                ok: false,
                file_name: None,
                version_number: None,
                path: None,
                error: Some(format!("Modrinth Versions HTTP {}", r.status())),
            }
        }
        Err(e) => {
            return ModrinthInstallResult {
                ok: false,
                file_name: None,
                version_number: None,
                path: None,
                error: Some(e.to_string()),
            }
        }
    };

    if versions.is_empty() {
        if let Ok(r) = client.get(&base_ver_url).send().await {
            if r.status().is_success() {
                versions = r.json::<Vec<Value>>().await.unwrap_or_default();
            }
        }
    }

    let latest = match versions.first() {
        Some(v) => v,
        None => {
            return ModrinthInstallResult {
                ok: false,
                file_name: None,
                version_number: None,
                path: None,
                error: Some("Не найдено версий проекта на Modrinth.".to_string()),
            }
        }
    };

    let files = latest.get("files").and_then(|v| v.as_array());
    let primary_file = files.and_then(|arr| {
        arr.iter()
            .find(|f| f.get("primary").and_then(|p| p.as_bool()).unwrap_or(false))
            .or_else(|| arr.first())
    });

    let (download_url, raw_filename) = match primary_file {
        Some(f) => (
            f.get("url").and_then(|u| u.as_str()).unwrap_or(""),
            f.get("filename").and_then(|n| n.as_str()).unwrap_or(""),
        ),
        None => ("", ""),
    };

    if download_url.is_empty() || raw_filename.is_empty() {
        return ModrinthInstallResult {
            ok: false,
            file_name: None,
            version_number: None,
            path: None,
            error: Some("Не найден файл для скачивания на Modrinth.".to_string()),
        };
    }

    let safe_file_name = Path::new(raw_filename)
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("mod.jar")
        .to_string();

    let target_root = payload
        .game_dir
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .map(PathBuf::from)
        .unwrap_or_else(default_minecraft_dir);

    let sub_folder = match project_type.as_str() {
        "shader" => "shaderpacks",
        "resourcepack" => "resourcepacks",
        _ => "mods",
    };

    let dest_dir = target_root.join(sub_folder);
    if let Err(e) = fs::create_dir_all(&dest_dir) {
        return ModrinthInstallResult {
            ok: false,
            file_name: None,
            version_number: None,
            path: None,
            error: Some(e.to_string()),
        };
    }

    let file_res = match client.get(download_url).send().await {
        Ok(r) if r.status().is_success() => r,
        Ok(r) => {
            return ModrinthInstallResult {
                ok: false,
                file_name: None,
                version_number: None,
                path: None,
                error: Some(format!("Download HTTP {}", r.status())),
            }
        }
        Err(e) => {
            return ModrinthInstallResult {
                ok: false,
                file_name: None,
                version_number: None,
                path: None,
                error: Some(e.to_string()),
            }
        }
    };

    let total_bytes = file_res.content_length().unwrap_or(0);
    let out_path = dest_dir.join(&safe_file_name);
    let mut file = match fs::File::create(&out_path) {
        Ok(f) => f,
        Err(e) => {
            return ModrinthInstallResult {
                ok: false,
                file_name: None,
                version_number: None,
                path: None,
                error: Some(e.to_string()),
            }
        }
    };

    let mut downloaded: u64 = 0;
    let mut stream = file_res.bytes_stream();
    while let Some(item) = stream.next().await {
        match item {
            Ok(chunk) => {
                if let Err(e) = file.write_all(&chunk) {
                    return ModrinthInstallResult {
                        ok: false,
                        file_name: None,
                        version_number: None,
                        path: None,
                        error: Some(e.to_string()),
                    };
                }
                downloaded += chunk.len() as u64;
                let percent = if total_bytes > 0 {
                    ((downloaded * 100) / total_bytes).min(100) as u8
                } else {
                    50
                };
                let _ = app.emit(
                    "download:progress",
                    DownloadProgressEvent {
                        project_id: payload.project_id.clone(),
                        file_name: safe_file_name.clone(),
                        downloaded_bytes: downloaded,
                        total_bytes,
                        percent,
                    },
                );
            }
            Err(e) => {
                return ModrinthInstallResult {
                    ok: false,
                    file_name: None,
                    version_number: None,
                    path: None,
                    error: Some(e.to_string()),
                };
            }
        }
    }

    let _ = app.emit(
        "download:progress",
        DownloadProgressEvent {
            project_id: payload.project_id,
            file_name: safe_file_name.clone(),
            downloaded_bytes: downloaded,
            total_bytes: total_bytes.max(downloaded),
            percent: 100,
        },
    );

    let version_number = latest
        .get("version_number")
        .and_then(|v| v.as_str())
        .unwrap_or("latest")
        .to_string();

    ModrinthInstallResult {
        ok: true,
        file_name: Some(safe_file_name),
        version_number: Some(version_number),
        path: Some(out_path.to_string_lossy().to_string()),
        error: None,
    }
}
