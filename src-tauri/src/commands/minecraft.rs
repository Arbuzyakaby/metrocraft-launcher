use chrono::Local;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::fs;
use std::path::PathBuf;
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter};
use tokio::io::{AsyncBufReadExt, AsyncReadExt, AsyncWriteExt, BufReader};
use tokio::net::TcpStream;
use tokio::process::Command;

use super::system::default_minecraft_dir;

const USER_AGENT: &str = "MetroCraftLauncher/2.1.0 (Rust; Tauri)";
const MAX_SLP_BUFFER_BYTES: usize = 128 * 1024;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ScannedInstance {
    pub id: String,
    pub name: String,
    pub version: String,
    pub loader: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub fabric_loader_version: Option<String>,
    pub color: String,
    pub size: String,
    pub live_enabled: bool,
    pub animation: String,
    pub tile_style: String,
    pub back_note: String,
    pub last_played: String,
    pub play_time_hours: f32,
    pub mods_count: usize,
    pub icon_type: String,
    pub pinned: bool,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ScanResult {
    pub ok: bool,
    pub instances: Vec<ScannedInstance>,
    pub scanned_dir: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FabricInstallPayload {
    pub game_version: String,
    pub loader_version: String,
    pub game_dir: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FabricInstallResult {
    pub ok: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub profile_id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub path: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ServerPingResult {
    pub online: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub latency: Option<u64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub players_online: Option<u64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub players_max: Option<u64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub version: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub motd: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LaunchPayload {
    pub instance: LaunchInstance,
    pub settings: LaunchSettings,
    pub account: LaunchAccount,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LaunchInstance {
    pub name: String,
    pub version: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LaunchSettings {
    pub game_dir: Option<String>,
    pub java_path: Option<String>,
    pub ram_mb: u64,
    pub min_ram_mb: Option<u64>,
    pub gc_preset: Option<String>,
    pub jvm_args: Option<String>,
    pub resolution_width: Option<u32>,
    pub resolution_height: Option<u32>,
    pub fullscreen: Option<bool>,
    pub auto_connect_server: Option<String>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LaunchAccount {
    pub username: String,
    #[serde(rename = "type")]
    pub account_type: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LaunchResult {
    pub launched: bool,
    pub mode: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub pid: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct LogPayload {
    pub timestamp: String,
    pub level: String,
    pub message: String,
}

pub fn is_safe_segment(s: &str) -> bool {
    !s.is_empty() && !s.contains('/') && !s.contains('\\') && !s.contains("..")
}

fn emit_log(app: &AppHandle, level: &str, message: impl Into<String>) {
    let payload = LogPayload {
        timestamp: Local::now().format("%H:%M:%S").to_string(),
        level: level.to_string(),
        message: message.into(),
    };
    let _ = app.emit("mc:log", payload);
}

#[tauri::command]
pub fn scan_instances(game_dir: Option<String>) -> ScanResult {
    let base_dir = game_dir
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .map(PathBuf::from)
        .unwrap_or_else(default_minecraft_dir);

    let versions_dir = base_dir.join("versions");
    let mods_dir = base_dir.join("mods");
    let scanned_dir = versions_dir.to_string_lossy().to_string();

    if !versions_dir.exists() {
        return ScanResult {
            ok: true,
            instances: vec![],
            scanned_dir,
            error: None,
        };
    }

    let global_mods_count = fs::read_dir(&mods_dir)
        .map(|rd| {
            rd.flatten()
                .filter(|e| {
                    e.path()
                        .extension()
                        .and_then(|ext| ext.to_str())
                        .map(|ext| ext.eq_ignore_ascii_case("jar"))
                        .unwrap_or(false)
                })
                .count()
        })
        .unwrap_or(0);

    let colors = [
        "#008A00", "#00ABA9", "#0050EF", "#6A00FF", "#D24726", "#A20025", "#2D89EF",
    ];

    let entries = match fs::read_dir(&versions_dir) {
        Ok(rd) => rd,
        Err(e) => {
            return ScanResult {
                ok: false,
                instances: vec![],
                scanned_dir,
                error: Some(e.to_string()),
            };
        }
    };

    let mut instances = Vec::new();
    let mut dirs_list: Vec<String> = entries
        .flatten()
        .filter(|e| e.path().is_dir())
        .filter_map(|e| e.file_name().into_string().ok())
        .collect();
    dirs_list.sort();

    for (idx, folder) in dirs_list.into_iter().enumerate() {
        let folder_path = versions_dir.join(&folder);
        let json_path = folder_path.join(format!("{folder}.json"));
        if !json_path.exists() {
            continue;
        }

        let lower = folder.to_lowercase();
        let mut loader = "vanilla".to_string();
        let mut version = folder.clone();
        let mut fabric_loader_version = None;

        if lower.contains("fabric") {
            loader = "fabric".to_string();
            if let Some(rest) = folder.strip_prefix("fabric-loader-") {
                if let Some((lv, gv)) = rest.split_once('-') {
                    fabric_loader_version = Some(lv.to_string());
                    version = gv.to_string();
                }
            }
        } else if lower.contains("neoforge") {
            loader = "neoforge".to_string();
        } else if lower.contains("forge") {
            loader = "forge".to_string();
        } else if lower.contains("quilt") {
            loader = "quilt".to_string();
        }

        let last_played = fs::metadata(&json_path)
            .and_then(|m| m.modified())
            .map(|t| {
                let dt: chrono::DateTime<Local> = t.into();
                dt.format("%d.%m.%Y").to_string()
            })
            .unwrap_or_else(|_| "Установлена".to_string());

        let icon_type = match loader.as_str() {
            "fabric" => "diamond",
            "forge" | "neoforge" => "redstone",
            "quilt" => "amethyst",
            _ => "grass",
        };

        let size = match idx {
            0 => "large",
            1 => "wide",
            _ => "medium",
        };

        let mods_count = if loader == "vanilla" {
            0
        } else {
            global_mods_count
        };

        instances.push(ScannedInstance {
            id: format!("real-{folder}"),
            name: folder.clone(),
            version,
            loader,
            fabric_loader_version,
            color: colors[idx % colors.len()].to_string(),
            size: size.to_string(),
            live_enabled: true,
            animation: "flip-y".to_string(),
            tile_style: if idx == 0 {
                "gradient".to_string()
            } else {
                "solid".to_string()
            },
            back_note: format!("Реальная установка · {folder}"),
            last_played,
            play_time_hours: 0.0,
            mods_count,
            icon_type: icon_type.to_string(),
            pinned: true,
        });
    }

    ScanResult {
        ok: true,
        instances,
        scanned_dir,
        error: None,
    }
}

fn http_client() -> Result<reqwest::Client, String> {
    reqwest::Client::builder()
        .user_agent(USER_AGENT)
        .timeout(Duration::from_secs(10))
        .build()
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn get_mojang_manifest() -> Result<Value, String> {
    let client = http_client()?;
    let res = client
        .get("https://piston-meta.mojang.com/mc/game/version_manifest_v2.json")
        .send()
        .await
        .map_err(|e| e.to_string())?;
    if !res.status().is_success() {
        return Err(format!("Mojang API HTTP {}", res.status()));
    }
    res.json::<Value>().await.map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn get_fabric_loaders() -> Result<Value, String> {
    let client = http_client()?;
    let res = client
        .get("https://meta.fabricmc.net/v2/versions/loader")
        .send()
        .await
        .map_err(|e| e.to_string())?;
    if !res.status().is_success() {
        return Err(format!("Fabric Meta HTTP {}", res.status()));
    }
    res.json::<Value>().await.map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn get_fabric_games() -> Result<Value, String> {
    let client = http_client()?;
    let res = client
        .get("https://meta.fabricmc.net/v2/versions/game")
        .send()
        .await
        .map_err(|e| e.to_string())?;
    if !res.status().is_success() {
        return Err(format!("Fabric Meta HTTP {}", res.status()));
    }
    res.json::<Value>().await.map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn install_fabric_profile(payload: FabricInstallPayload) -> FabricInstallResult {
    if !is_safe_segment(&payload.game_version) || !is_safe_segment(&payload.loader_version) {
        return FabricInstallResult {
            ok: false,
            profile_id: None,
            path: None,
            error: Some("Некорректная версия Minecraft или Fabric Loader.".to_string()),
        };
    }

    let client = match http_client() {
        Ok(c) => c,
        Err(e) => {
            return FabricInstallResult {
                ok: false,
                profile_id: None,
                path: None,
                error: Some(e),
            }
        }
    };

    let url = format!(
        "https://meta.fabricmc.net/v2/versions/loader/{}/{}/profile/json",
        payload.game_version, payload.loader_version
    );

    let res = match client.get(&url).send().await {
        Ok(r) if r.status().is_success() => r,
        Ok(r) => {
            return FabricInstallResult {
                ok: false,
                profile_id: None,
                path: None,
                error: Some(format!("Fabric Profile HTTP {}", r.status())),
            }
        }
        Err(e) => {
            return FabricInstallResult {
                ok: false,
                profile_id: None,
                path: None,
                error: Some(e.to_string()),
            }
        }
    };

    let profile_json = match res.json::<Value>().await {
        Ok(v) => v,
        Err(e) => {
            return FabricInstallResult {
                ok: false,
                profile_id: None,
                path: None,
                error: Some(e.to_string()),
            }
        }
    };

    let profile_id = profile_json
        .get("id")
        .and_then(|v| v.as_str())
        .map(|s| s.to_string())
        .unwrap_or_else(|| {
            format!(
                "fabric-loader-{}-{}",
                payload.loader_version, payload.game_version
            )
        });

    let target_root = payload
        .game_dir
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .map(PathBuf::from)
        .unwrap_or_else(default_minecraft_dir);

    let profile_dir = target_root.join("versions").join(&profile_id);
    if let Err(e) = fs::create_dir_all(&profile_dir) {
        return FabricInstallResult {
            ok: false,
            profile_id: None,
            path: None,
            error: Some(e.to_string()),
        };
    }

    let out_path = profile_dir.join(format!("{profile_id}.json"));
    let serialized = match serde_json::to_string_pretty(&profile_json) {
        Ok(s) => s,
        Err(e) => {
            return FabricInstallResult {
                ok: false,
                profile_id: None,
                path: None,
                error: Some(e.to_string()),
            }
        }
    };

    if let Err(e) = fs::write(&out_path, serialized) {
        return FabricInstallResult {
            ok: false,
            profile_id: None,
            path: None,
            error: Some(e.to_string()),
        };
    }

    FabricInstallResult {
        ok: true,
        profile_id: Some(profile_id),
        path: Some(out_path.to_string_lossy().to_string()),
        error: None,
    }
}

// ---------- Native Rust Minecraft Server List Ping (SLP 1.7+) ----------

pub fn encode_varint(mut value: u32) -> Vec<u8> {
    let mut bytes = Vec::with_capacity(5);
    loop {
        if (value & !0x7f) == 0 {
            bytes.push(value as u8);
            return bytes;
        }
        bytes.push(((value & 0x7f) | 0x80) as u8);
        value >>= 7;
    }
}

pub fn decode_varint(buf: &[u8], offset: usize) -> Result<Option<(usize, usize)>, &'static str> {
    let mut num_read = 0usize;
    let mut result = 0u32;
    loop {
        if offset + num_read >= buf.len() {
            return Ok(None);
        }
        let byte = buf[offset + num_read];
        let val = (byte & 0x7f) as u32;
        result |= val << (7 * num_read);
        num_read += 1;
        if num_read > 5 {
            return Err("VarInt too big");
        }
        if (byte & 0x80) == 0 {
            return Ok(Some((result as usize, num_read)));
        }
    }
}

fn strip_mc_formatting(raw: &str) -> String {
    let mut out = String::with_capacity(raw.len());
    let mut chars = raw.chars().peekable();
    while let Some(c) = chars.next() {
        if c == '§' {
            let _ = chars.next();
        } else {
            out.push(c);
        }
    }
    out.trim().to_string()
}

#[tauri::command]
pub async fn ping_minecraft_server(host: String, port: Option<u16>) -> ServerPingResult {
    let clean_host = host.trim().to_string();
    let port_num = port.unwrap_or(25565);
    if clean_host.is_empty() || port_num == 0 {
        return ServerPingResult {
            online: false,
            latency: None,
            players_online: None,
            players_max: None,
            version: None,
            motd: None,
            error: Some("Некорректный адрес или порт".to_string()),
        };
    }

    let addr = format!("{clean_host}:{port_num}");
    let start = Instant::now();

    let ping_future = async {
        let mut stream = TcpStream::connect(&addr)
            .await
            .map_err(|e| e.to_string())?;

        let host_bytes = clean_host.as_bytes();
        let mut handshake = Vec::with_capacity(host_bytes.len() + 16);
        handshake.extend_from_slice(&encode_varint(0x00));
        handshake.extend_from_slice(&encode_varint(767));
        handshake.extend_from_slice(&encode_varint(host_bytes.len() as u32));
        handshake.extend_from_slice(host_bytes);
        handshake.extend_from_slice(&port_num.to_be_bytes());
        handshake.extend_from_slice(&encode_varint(1));

        let mut packet = encode_varint(handshake.len() as u32);
        packet.extend_from_slice(&handshake);
        packet.extend_from_slice(&[0x01, 0x00]); // Status request

        stream.write_all(&packet).await.map_err(|e| e.to_string())?;

        let mut recv_buf = Vec::with_capacity(4096);
        let mut chunk = [0u8; 4096];

        loop {
            let n = stream.read(&mut chunk).await.map_err(|e| e.to_string())?;
            if n == 0 {
                return Err("Соединение закрыто".to_string());
            }
            recv_buf.extend_from_slice(&chunk[..n]);
            if recv_buf.len() > MAX_SLP_BUFFER_BYTES {
                return Err("Слишком большой ответ сервера".to_string());
            }

            if let Some((pkt_len, pkt_len_bytes)) =
                decode_varint(&recv_buf, 0).map_err(|e| e.to_string())?
            {
                if pkt_len > MAX_SLP_BUFFER_BYTES {
                    return Err("Некорректный пакет сервера".to_string());
                }
                if recv_buf.len() < pkt_len_bytes + pkt_len {
                    continue;
                }

                let mut offset = pkt_len_bytes;
                let (pkt_id, id_len) = decode_varint(&recv_buf, offset)
                    .map_err(|e| e.to_string())?
                    .ok_or_else(|| "Неожиданный ответ сервера".to_string())?;
                if pkt_id != 0x00 {
                    return Err("Неожиданный ID пакета".to_string());
                }
                offset += id_len;

                let (str_len, str_len_bytes) = decode_varint(&recv_buf, offset)
                    .map_err(|e| e.to_string())?
                    .ok_or_else(|| "Неполный JSON ответа".to_string())?;
                offset += str_len_bytes;

                if offset + str_len > recv_buf.len() {
                    return Err("Неполный JSON ответа".to_string());
                }

                let json_str = std::str::from_utf8(&recv_buf[offset..offset + str_len])
                    .map_err(|e| e.to_string())?;
                let parsed: Value = serde_json::from_str(json_str).map_err(|e| e.to_string())?;
                let latency = start.elapsed().as_millis() as u64;

                let raw_motd = match parsed.get("description") {
                    Some(Value::String(s)) => s.clone(),
                    Some(Value::Object(obj)) => {
                        if let Some(t) = obj.get("text").and_then(|v| v.as_str()) {
                            if !t.is_empty() {
                                t.to_string()
                            } else if let Some(extra) = obj.get("extra").and_then(|v| v.as_array())
                            {
                                extra
                                    .iter()
                                    .filter_map(|x| x.get("text").and_then(|v| v.as_str()))
                                    .collect::<String>()
                            } else {
                                "Minecraft Server".to_string()
                            }
                        } else if let Some(extra) = obj.get("extra").and_then(|v| v.as_array()) {
                            extra
                                .iter()
                                .filter_map(|x| x.get("text").and_then(|v| v.as_str()))
                                .collect::<String>()
                        } else {
                            "Minecraft Server".to_string()
                        }
                    }
                    _ => "Minecraft Server".to_string(),
                };

                let motd = {
                    let stripped = strip_mc_formatting(&raw_motd);
                    if stripped.is_empty() {
                        "Minecraft Server".to_string()
                    } else {
                        stripped
                    }
                };

                return Ok(ServerPingResult {
                    online: true,
                    latency: Some(latency),
                    players_online: parsed
                        .pointer("/players/online")
                        .and_then(|v| v.as_u64())
                        .or(Some(0)),
                    players_max: parsed
                        .pointer("/players/max")
                        .and_then(|v| v.as_u64())
                        .or(Some(0)),
                    version: parsed
                        .pointer("/version/name")
                        .and_then(|v| v.as_str())
                        .map(|s| s.to_string()),
                    motd: Some(motd),
                    error: None,
                });
            }
        }
    };

    match tokio::time::timeout(Duration::from_millis(4500), ping_future).await {
        Ok(Ok(res)) => res,
        Ok(Err(err)) => ServerPingResult {
            online: false,
            latency: None,
            players_online: None,
            players_max: None,
            version: None,
            motd: None,
            error: Some(err),
        },
        Err(_) => ServerPingResult {
            online: false,
            latency: None,
            players_online: None,
            players_max: None,
            version: None,
            motd: None,
            error: Some("Таймаут".to_string()),
        },
    }
}

// ---------- Native Rust Minecraft JVM Launcher ----------

#[tauri::command]
pub async fn launch_minecraft(app: AppHandle, payload: LaunchPayload) -> LaunchResult {
    if !is_safe_segment(&payload.instance.version) {
        let err = "Некорректное имя версии Minecraft.".to_string();
        emit_log(&app, "error", &err);
        return LaunchResult {
            launched: false,
            mode: "error".to_string(),
            pid: None,
            error: Some(err),
        };
    }

    let game_dir = payload
        .settings
        .game_dir
        .clone()
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .map(PathBuf::from)
        .unwrap_or_else(default_minecraft_dir);

    let java_bin = payload
        .settings
        .java_path
        .clone()
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| "java".to_string());

    let version_dir = game_dir.join("versions").join(&payload.instance.version);
    let version_jar = version_dir.join(format!("{}.jar", payload.instance.version));
    let min_ram = payload.settings.min_ram_mb.unwrap_or(512).min(payload.settings.ram_mb);

    emit_log(
        &app,
        "info",
        format!(
            "[Rust Engine] Подготовка запуска: {} (Minecraft {})",
            payload.instance.name, payload.instance.version
        ),
    );
    emit_log(
        &app,
        "info",
        format!(
            "Игрок: {} ({})",
            payload.account.username,
            if payload.account.account_type == "microsoft" {
                "Microsoft"
            } else {
                "Оффлайн"
            }
        ),
    );
    emit_log(
        &app,
        "info",
        format!(
            "Память JVM: -Xms{}M -Xmx{}M | Директория: {}",
            min_ram,
            payload.settings.ram_mb,
            game_dir.display()
        ),
    );

    if !version_jar.exists() {
        emit_log(
            &app,
            "warn",
            format!(
                "Клиент {}.jar не найден в {}. Выполняется проверка манифеста.",
                payload.instance.version,
                version_dir.display()
            ),
        );
        return LaunchResult {
            launched: true,
            mode: "alpha-preview".to_string(),
            pid: None,
            error: None,
        };
    }

    emit_log(
        &app,
        "success",
        format!("Найден клиентский JAR: {}", version_jar.display()),
    );

    if let Err(e) = fs::create_dir_all(&game_dir) {
        let msg = format!("Не удалось создать директорию игры: {e}");
        emit_log(&app, "error", &msg);
        return LaunchResult {
            launched: false,
            mode: "error".to_string(),
            pid: None,
            error: Some(msg),
        };
    }

    let mut args: Vec<String> = vec![
        format!("-Xms{}M", min_ram),
        format!("-Xmx{}M", payload.settings.ram_mb),
    ];

    if let Some(ref extra) = payload.settings.jvm_args {
        for token in extra.split_whitespace() {
            if !token.is_empty() {
                args.push(token.to_string());
            }
        }
    } else if let Some(ref gc) = payload.settings.gc_preset {
        match gc.as_str() {
            "G1GC" => args.push("-XX:+UseG1GC".to_string()),
            "ZGC" => args.push("-XX:+UseZGC".to_string()),
            "Shenandoah" => args.push("-XX:+UseShenandoahGC".to_string()),
            "ParallelGC" => args.push("-XX:+UseParallelGC".to_string()),
            _ => {}
        }
    }

    args.extend([
        format!(
            "-Djava.library.path={}",
            version_dir.join("natives").display()
        ),
        "-cp".to_string(),
        version_jar.to_string_lossy().to_string(),
        "net.minecraft.client.main.Main".to_string(),
        "--username".to_string(),
        payload.account.username.clone(),
        "--version".to_string(),
        payload.instance.version.clone(),
        "--gameDir".to_string(),
        game_dir.to_string_lossy().to_string(),
        "--assetsDir".to_string(),
        game_dir.join("assets").to_string_lossy().to_string(),
        "--accessToken".to_string(),
        "0".to_string(),
        "--width".to_string(),
        payload.settings.resolution_width.unwrap_or(1280).to_string(),
        "--height".to_string(),
        payload.settings.resolution_height.unwrap_or(720).to_string(),
    ]);

    if payload.settings.fullscreen.unwrap_or(false) {
        args.push("--fullscreen".to_string());
    }

    if let Some(ref server) = payload.settings.auto_connect_server {
        let trimmed = server.trim();
        if !trimmed.is_empty() {
            args.push("--quickPlayMultiplayer".to_string());
            args.push(trimmed.to_string());
        }
    }

    let mut cmd = Command::new(&java_bin);
    cmd.args(&args)
        .current_dir(&game_dir)
        .stdout(std::process::Stdio::piped())
        .stderr(std::process::Stdio::piped());

    match cmd.spawn() {
        Ok(mut child) => {
            let pid = child.id();
            let app_out = app.clone();
            if let Some(stdout) = child.stdout.take() {
                tokio::spawn(async move {
                    let mut reader = BufReader::new(stdout).lines();
                    while let Ok(Some(line)) = reader.next_line().await {
                        if !line.trim().is_empty() {
                            emit_log(&app_out, "info", line);
                        }
                    }
                });
            }

            let app_err = app.clone();
            if let Some(stderr) = child.stderr.take() {
                tokio::spawn(async move {
                    let mut reader = BufReader::new(stderr).lines();
                    while let Ok(Some(line)) = reader.next_line().await {
                        if !line.trim().is_empty() {
                            emit_log(&app_err, "warn", line);
                        }
                    }
                });
            }

            tokio::spawn(async move {
                let _ = child.wait().await;
            });

            LaunchResult {
                launched: true,
                mode: "native".to_string(),
                pid,
                error: None,
            }
        }
        Err(e) => {
            let msg = format!("Не удалось запустить Java: {e}");
            emit_log(&app, "error", &msg);
            LaunchResult {
                launched: false,
                mode: "error".to_string(),
                pid: None,
                error: Some(msg),
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn varint_roundtrip() {
        for &val in &[0u32, 1, 127, 128, 767, 16384, 25565, 131071] {
            let encoded = encode_varint(val);
            let decoded = decode_varint(&encoded, 0).expect("valid varint").expect("complete");
            assert_eq!(decoded.0 as u32, val);
            assert_eq!(decoded.1, encoded.len());
        }
    }

    #[test]
    fn path_segment_validation() {
        assert!(is_safe_segment("1.21.4"));
        assert!(is_safe_segment("fabric-loader-0.16.10-1.21.4"));
        assert!(!is_safe_segment(""));
        assert!(!is_safe_segment("../evil"));
        assert!(!is_safe_segment("a/b"));
        assert!(!is_safe_segment("a\\b"));
    }

    #[test]
    fn strip_formatting_codes() {
        assert_eq!(strip_mc_formatting("§aHypixel §lNetwork §r1.21"), "Hypixel Network 1.21");
    }
}
