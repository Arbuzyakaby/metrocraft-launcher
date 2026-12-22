use serde::Serialize;
use std::path::PathBuf;
use std::process::Command;
use sysinfo::System;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct JavaInstallation {
    pub path: String,
    pub version: String,
    pub vendor: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SystemInfo {
    pub platform: String,
    pub arch: String,
    pub hostname: String,
    pub total_ram_mb: u64,
    pub free_ram_mb: u64,
    pub cpu_count: usize,
    pub cpu_brand: String,
    pub default_game_dir: String,
    pub java_version: String,
    pub java_path: String,
    pub backend: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LiveTelemetry {
    pub cpu_usage_percent: f32,
    pub used_ram_mb: u64,
    pub total_ram_mb: u64,
    pub free_ram_mb: u64,
    pub process_count: usize,
}

pub fn default_minecraft_dir() -> PathBuf {
    if cfg!(target_os = "windows") {
        dirs::data_dir()
            .unwrap_or_else(|| PathBuf::from("."))
            .join(".minecraft")
    } else if cfg!(target_os = "macos") {
        dirs::data_dir()
            .unwrap_or_else(|| PathBuf::from("."))
            .join("minecraft")
    } else {
        dirs::home_dir()
            .unwrap_or_else(|| PathBuf::from("."))
            .join(".minecraft")
    }
}

fn probe_java_binary(java_bin: &str) -> Option<JavaInstallation> {
    let output = Command::new(java_bin).arg("-version").output().ok()?;
    let stderr = String::from_utf8_lossy(&output.stderr);
    let stdout = String::from_utf8_lossy(&output.stdout);
    let combined = if !stderr.is_empty() {
        stderr.to_string()
    } else {
        stdout.to_string()
    };

    let version = extract_quoted_version(&combined).unwrap_or_else(|| "Установлена".to_string());
    let vendor = if combined.contains("Temurin") || combined.contains("Adoptium") {
        "Eclipse Adoptium"
    } else if combined.contains("Zulu") {
        "Azul Zulu"
    } else if combined.contains("GraalVM") {
        "GraalVM"
    } else if combined.contains("OpenJDK") {
        "OpenJDK"
    } else if combined.contains("Java(TM)") {
        "Oracle JDK"
    } else {
        "Java Runtime"
    };

    Some(JavaInstallation {
        path: java_bin.to_string(),
        version,
        vendor: vendor.to_string(),
    })
}

fn extract_quoted_version(text: &str) -> Option<String> {
    let idx = text.find("version \"")?;
    let rest = &text[idx + 9..];
    let end = rest.find('"')?;
    Some(rest[..end].to_string())
}

fn find_java_in_path() -> Option<String> {
    let cmd = if cfg!(target_os = "windows") {
        "where"
    } else {
        "which"
    };
    let output = Command::new(cmd).arg("java").output().ok()?;
    if !output.status.success() {
        return None;
    }
    let out = String::from_utf8_lossy(&output.stdout);
    out.lines()
        .next()
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
}

#[tauri::command]
pub async fn detect_java_installations() -> Vec<JavaInstallation> {
    tokio::task::spawn_blocking(|| {
        let mut candidates: Vec<String> = Vec::new();
        if let Some(in_path) = find_java_in_path() {
            candidates.push(in_path);
        }
        if let Ok(java_home) = std::env::var("JAVA_HOME") {
            let exe = if cfg!(target_os = "windows") {
                "java.exe"
            } else {
                "java"
            };
            let p = PathBuf::from(java_home).join("bin").join(exe);
            if p.exists() {
                candidates.push(p.to_string_lossy().to_string());
            }
        }

        #[cfg(target_os = "windows")]
        {
            for root in [
                "C:\\Program Files\\Eclipse Adoptium",
                "C:\\Program Files\\Java",
                "C:\\Program Files\\Zulu",
                "C:\\Program Files\\Microsoft",
            ] {
                if let Ok(entries) = std::fs::read_dir(root) {
                    for entry in entries.flatten() {
                        let bin = entry.path().join("bin").join("java.exe");
                        if bin.exists() {
                            candidates.push(bin.to_string_lossy().to_string());
                        }
                    }
                }
            }
        }

        #[cfg(not(target_os = "windows"))]
        {
            if let Ok(entries) = std::fs::read_dir("/usr/lib/jvm") {
                for entry in entries.flatten() {
                    let bin = entry.path().join("bin").join("java");
                    if bin.exists() {
                        candidates.push(bin.to_string_lossy().to_string());
                    }
                }
            }
        }

        let mut seen = std::collections::HashSet::new();
        let mut found = Vec::new();
        for c in candidates {
            if seen.insert(c.clone()) {
                if let Some(info) = probe_java_binary(&c) {
                    found.push(info);
                }
            }
        }
        found
    })
    .await
    .unwrap_or_default()
}

#[tauri::command]
pub async fn get_system_info() -> SystemInfo {
    tokio::task::spawn_blocking(|| {
        let mut sys = System::new_all();
        sys.refresh_memory();
        sys.refresh_cpu_all();

        let total_ram_mb = sys.total_memory() / (1024 * 1024);
        let free_ram_mb = sys.available_memory() / (1024 * 1024);
        let cpu_count = sys.cpus().len().max(1);
        let cpu_brand = sys
            .cpus()
            .first()
            .map(|c| c.brand().trim().to_string())
            .filter(|s| !s.is_empty())
            .unwrap_or_else(|| "CPU".to_string());
        let hostname = System::host_name().unwrap_or_else(|| "METRO-PC".to_string());

        let (java_version, java_path) = match find_java_in_path()
            .and_then(|p| probe_java_binary(&p))
            .or_else(|| probe_java_binary("java"))
        {
            Some(j) => (format!("{} ({})", j.version, j.vendor), j.path),
            None => ("Не найдена".to_string(), String::new()),
        };

        SystemInfo {
            platform: std::env::consts::OS.to_string(),
            arch: std::env::consts::ARCH.to_string(),
            hostname,
            total_ram_mb,
            free_ram_mb,
            cpu_count,
            cpu_brand,
            default_game_dir: default_minecraft_dir().to_string_lossy().to_string(),
            java_version,
            java_path,
            backend: format!("Rust + Tauri v2 ({})", env!("CARGO_PKG_VERSION")),
        }
    })
    .await
    .unwrap_or_else(|_| SystemInfo {
        platform: std::env::consts::OS.to_string(),
        arch: std::env::consts::ARCH.to_string(),
        hostname: "METRO-PC".to_string(),
        total_ram_mb: 8192,
        free_ram_mb: 4096,
        cpu_count: 4,
        cpu_brand: "CPU".to_string(),
        default_game_dir: default_minecraft_dir().to_string_lossy().to_string(),
        java_version: "Не найдена".to_string(),
        java_path: String::new(),
        backend: "Rust + Tauri v2".to_string(),
    })
}

#[tauri::command]
pub async fn get_live_telemetry() -> LiveTelemetry {
    tokio::task::spawn_blocking(|| {
        let mut sys = System::new();
        sys.refresh_memory();
        sys.refresh_cpu_usage();
        std::thread::sleep(std::time::Duration::from_millis(120));
        sys.refresh_cpu_usage();

        let total_ram_mb = sys.total_memory() / (1024 * 1024);
        let free_ram_mb = sys.available_memory() / (1024 * 1024);
        let used_ram_mb = total_ram_mb.saturating_sub(free_ram_mb);
        let cpu_usage_percent = sys.global_cpu_usage();

        LiveTelemetry {
            cpu_usage_percent,
            used_ram_mb,
            total_ram_mb,
            free_ram_mb,
            process_count: sys.processes().len(),
        }
    })
    .await
    .unwrap_or(LiveTelemetry {
        cpu_usage_percent: 0.0,
        used_ram_mb: 0,
        total_ram_mb: 8192,
        free_ram_mb: 8192,
        process_count: 0,
    })
}
