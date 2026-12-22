use serde::Serialize;
use serde_json::Value;
use std::time::Duration;

#[derive(Debug, Serialize)]
pub struct WikiNewsResult {
    pub ok: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub html: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
}

#[tauri::command]
pub async fn get_wiki_news_html() -> WikiNewsResult {
    let url = "https://ru.minecraft.wiki/api.php?action=parse&text=%7B%7B%D0%9D%D0%BE%D0%B2%D0%BE%D1%81%D1%82%D0%B8%7D%7D&prop=text&format=json";
    let client = match reqwest::Client::builder()
        .user_agent("MetroCraftLauncher/2.0.0 (Rust; Tauri)")
        .timeout(Duration::from_secs(9))
        .build()
    {
        Ok(c) => c,
        Err(e) => {
            return WikiNewsResult {
                ok: false,
                html: None,
                error: Some(e.to_string()),
            }
        }
    };

    match client.get(url).send().await {
        Ok(res) if res.status().is_success() => match res.json::<Value>().await {
            Ok(data) => {
                let html = data
                    .pointer("/parse/text/*")
                    .and_then(|v| v.as_str())
                    .unwrap_or("")
                    .to_string();
                WikiNewsResult {
                    ok: true,
                    html: Some(html),
                    error: None,
                }
            }
            Err(e) => WikiNewsResult {
                ok: false,
                html: None,
                error: Some(e.to_string()),
            },
        },
        Ok(res) => WikiNewsResult {
            ok: false,
            html: None,
            error: Some(format!("Wiki HTTP {}", res.status())),
        },
        Err(e) => WikiNewsResult {
            ok: false,
            html: None,
            error: Some(e.to_string()),
        },
    }
}
