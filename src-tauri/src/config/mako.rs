use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;

pub fn get_config_path() -> PathBuf {
    let home = std::env::var("HOME").expect("HOME not set");
    PathBuf::from(home).join(".config/mako/config")
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MakoConfig {
    pub background_color: String,
    pub text_color: String,
    pub border_color: String,
    pub border_size: i32,
    pub border_radius: i32,
    pub width: i32,
    pub height: i32,
    pub margin: i32,
    pub padding: i32,
    pub font: String,
    pub default_timeout: i32,
    pub anchor: String,
}

impl Default for MakoConfig {
    fn default() -> Self {
        Self {
            background_color: "#1f1f28".to_string(),
            text_color: "#dcd7ba".to_string(),
            border_color: "#dcd7ba".to_string(),
            border_size: 2,
            border_radius: 8,
            width: 300,
            height: 100,
            margin: 10,
            padding: 10,
            font: "monospace 12".to_string(),
            default_timeout: 5000,
            anchor: "top-right".to_string(),
        }
    }
}

/// Parse Mako config file
pub fn parse_mako_config() -> MakoConfig {
    let config_path = get_config_path();
    let mut config = MakoConfig::default();

    if let Ok(content) = fs::read_to_string(&config_path) {
        for line in content.lines() {
            let line = line.trim();

            // Skip comments and includes
            if line.is_empty() || line.starts_with('#') || line.starts_with("include") {
                continue;
            }

            if let Some((key, value)) = line.split_once('=') {
                let key = key.trim();
                let value = value.trim();

                match key {
                    "background-color" => config.background_color = value.to_string(),
                    "text-color" => config.text_color = value.to_string(),
                    "border-color" => config.border_color = value.to_string(),
                    "border-size" => config.border_size = value.parse().unwrap_or(2),
                    "border-radius" => config.border_radius = value.parse().unwrap_or(8),
                    "width" => config.width = value.parse().unwrap_or(300),
                    "height" => config.height = value.parse().unwrap_or(100),
                    "margin" => config.margin = value.parse().unwrap_or(10),
                    "padding" => config.padding = value.parse().unwrap_or(10),
                    "font" => config.font = value.to_string(),
                    "default-timeout" => config.default_timeout = value.parse().unwrap_or(5000),
                    "anchor" => config.anchor = value.to_string(),
                    _ => {}
                }
            }
        }
    }

    config
}

/// Generate Mako config content
pub fn generate_config_content(config: &MakoConfig) -> String {
    format!(
        r#"# HyprPanel Generated Mako Config

background-color={}
text-color={}
border-color={}
border-size={}
border-radius={}
width={}
height={}
margin={}
padding={}
font={}
default-timeout={}
anchor={}
"#,
        config.background_color,
        config.text_color,
        config.border_color,
        config.border_size,
        config.border_radius,
        config.width,
        config.height,
        config.margin,
        config.padding,
        config.font,
        config.default_timeout,
        config.anchor,
    )
}

/// Write Mako config to file
pub fn write_config(config: &MakoConfig) -> Result<(), String> {
    let content = generate_config_content(config);
    let path = get_config_path();

    // Ensure directory exists
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("Failed to create mako dir: {}", e))?;
    }

    fs::write(&path, content).map_err(|e| format!("Failed to write Mako config: {}", e))
}

/// Reload Mako notifications
pub fn reload_mako() -> Result<(), String> {
    std::process::Command::new("makoctl")
        .arg("reload")
        .output()
        .map_err(|e| format!("Failed to reload Mako: {}", e))?;
    Ok(())
}
