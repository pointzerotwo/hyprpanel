use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KittyConfig {
    pub font_family: String,
    pub font_size: f32,
    pub background_color: String,
    pub foreground_color: String,
    pub cursor_color: String,
    pub selection_background: String,
    pub selection_foreground: String,
    pub background_opacity: f32,
    pub window_padding_width: u32,
}

impl Default for KittyConfig {
    fn default() -> Self {
        Self {
            font_family: "monospace".to_string(),
            font_size: 12.0,
            background_color: "#1f1f28".to_string(),
            foreground_color: "#dcd7ba".to_string(),
            cursor_color: "#c8c093".to_string(),
            selection_background: "#2d4f67".to_string(),
            selection_foreground: "#c8c093".to_string(),
            background_opacity: 1.0,
            window_padding_width: 10,
        }
    }
}

pub fn get_config_path() -> PathBuf {
    let home = std::env::var("HOME").expect("HOME not set");
    PathBuf::from(home).join(".config/kitty/kitty.conf")
}

pub fn parse_kitty_config() -> KittyConfig {
    let path = get_config_path();
    let mut config = KittyConfig::default();

    if !path.exists() {
        return config;
    }

    let content = match fs::read_to_string(&path) {
        Ok(c) => c,
        Err(_) => return config,
    };

    for line in content.lines() {
        let line = line.trim();
        if line.is_empty() || line.starts_with('#') {
            continue;
        }

        let parts: Vec<&str> = line.splitn(2, ' ').collect();
        if parts.len() != 2 {
            continue;
        }

        let key = parts[0].trim();
        let value = parts[1].trim();

        match key {
            "font_family" => config.font_family = value.to_string(),
            "font_size" => config.font_size = value.parse().unwrap_or(12.0),
            "background" => config.background_color = value.to_string(),
            "foreground" => config.foreground_color = value.to_string(),
            "cursor" => config.cursor_color = value.to_string(),
            "selection_background" => config.selection_background = value.to_string(),
            "selection_foreground" => config.selection_foreground = value.to_string(),
            "background_opacity" => config.background_opacity = value.parse().unwrap_or(1.0),
            "window_padding_width" => config.window_padding_width = value.parse().unwrap_or(10),
            _ => {}
        }
    }

    config
}

pub fn write_config(config: &KittyConfig) -> Result<(), String> {
    let path = get_config_path();

    // Ensure directory exists
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("Failed to create kitty config dir: {}", e))?;
    }

    // Read existing content to preserve unmanaged settings
    let existing = fs::read_to_string(&path).unwrap_or_default();
    let mut preserved_lines: Vec<String> = Vec::new();

    let managed_keys = [
        "font_family", "font_size", "background", "foreground",
        "cursor", "selection_background", "selection_foreground",
        "background_opacity", "window_padding_width",
    ];

    for line in existing.lines() {
        let trimmed = line.trim();
        if trimmed.is_empty() || trimmed.starts_with('#') {
            preserved_lines.push(line.to_string());
            continue;
        }

        let key = trimmed.split_whitespace().next().unwrap_or("");
        if !managed_keys.contains(&key) {
            preserved_lines.push(line.to_string());
        }
    }

    // Build new config
    let mut output = String::new();

    // Add HyprPanel managed section
    output.push_str("\n# === HyprPanel Managed ===\n");
    output.push_str(&format!("font_family {}\n", config.font_family));
    output.push_str(&format!("font_size {}\n", config.font_size));
    output.push_str(&format!("background {}\n", config.background_color));
    output.push_str(&format!("foreground {}\n", config.foreground_color));
    output.push_str(&format!("cursor {}\n", config.cursor_color));
    output.push_str(&format!("selection_background {}\n", config.selection_background));
    output.push_str(&format!("selection_foreground {}\n", config.selection_foreground));
    output.push_str(&format!("background_opacity {}\n", config.background_opacity));
    output.push_str(&format!("window_padding_width {}\n", config.window_padding_width));
    output.push_str("# === End HyprPanel ===\n\n");

    // Add preserved content
    for line in preserved_lines {
        if !line.contains("=== HyprPanel") && !line.contains("=== End HyprPanel") {
            output.push_str(&line);
            output.push('\n');
        }
    }

    fs::write(&path, output).map_err(|e| format!("Failed to write kitty config: {}", e))
}

pub fn reload_kitty() -> Result<(), String> {
    // Kitty can be reloaded by sending SIGUSR1
    let _ = std::process::Command::new("pkill")
        .args(["-USR1", "kitty"])
        .status();
    Ok(())
}
