use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;

pub fn get_config_path() -> PathBuf {
    let home = std::env::var("HOME").expect("HOME not set");
    PathBuf::from(home).join(".config/waybar")
}

pub fn get_config_file() -> PathBuf {
    let config_path = get_config_path();
    // Try jsonc first, then json, then config
    let jsonc = config_path.join("config.jsonc");
    if jsonc.exists() {
        return jsonc;
    }
    let json = config_path.join("config.json");
    if json.exists() {
        return json;
    }
    config_path.join("config")
}

pub fn get_style_file() -> PathBuf {
    get_config_path().join("style.css")
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WaybarConfig {
    pub position: String,
    pub height: i32,
    pub spacing: i32,
    pub modules_left: Vec<String>,
    pub modules_center: Vec<String>,
    pub modules_right: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WaybarStyle {
    pub font_family: String,
    pub font_size: i32,
    pub background_color: String,
    pub foreground_color: String,
    pub border_radius: i32,
    pub padding: i32,
    pub margin: i32,
}

impl Default for WaybarConfig {
    fn default() -> Self {
        Self {
            position: "top".to_string(),
            height: 26,
            spacing: 0,
            modules_left: vec!["hyprland/workspaces".to_string()],
            modules_center: vec!["clock".to_string()],
            modules_right: vec!["network".to_string(), "pulseaudio".to_string(), "battery".to_string()],
        }
    }
}

impl Default for WaybarStyle {
    fn default() -> Self {
        Self {
            font_family: "monospace".to_string(),
            font_size: 12,
            background_color: "#1f1f28".to_string(),
            foreground_color: "#dcd7ba".to_string(),
            border_radius: 0,
            padding: 0,
            margin: 0,
        }
    }
}

/// Parse Waybar config JSONC file
pub fn parse_waybar_config() -> WaybarConfig {
    let config_file = get_config_file();
    let mut config = WaybarConfig::default();

    if let Ok(content) = fs::read_to_string(&config_file) {
        // Strip JSONC comments for parsing
        let json_content = strip_jsonc_comments(&content);

        if let Ok(json) = serde_json::from_str::<serde_json::Value>(&json_content) {
            if let Some(pos) = json.get("position").and_then(|v| v.as_str()) {
                config.position = pos.to_string();
            }
            if let Some(h) = json.get("height").and_then(|v| v.as_i64()) {
                config.height = h as i32;
            }
            if let Some(s) = json.get("spacing").and_then(|v| v.as_i64()) {
                config.spacing = s as i32;
            }
            if let Some(arr) = json.get("modules-left").and_then(|v| v.as_array()) {
                config.modules_left = arr.iter()
                    .filter_map(|v| v.as_str().map(String::from))
                    .collect();
            }
            if let Some(arr) = json.get("modules-center").and_then(|v| v.as_array()) {
                config.modules_center = arr.iter()
                    .filter_map(|v| v.as_str().map(String::from))
                    .collect();
            }
            if let Some(arr) = json.get("modules-right").and_then(|v| v.as_array()) {
                config.modules_right = arr.iter()
                    .filter_map(|v| v.as_str().map(String::from))
                    .collect();
            }
        }
    }

    config
}

/// Parse Waybar style.css
pub fn parse_waybar_style() -> WaybarStyle {
    let style_file = get_style_file();
    let mut style = WaybarStyle::default();

    if let Ok(content) = fs::read_to_string(&style_file) {
        // Parse basic CSS properties from the * block
        for line in content.lines() {
            let line = line.trim();

            if line.starts_with("font-family:") {
                if let Some(value) = extract_css_value(line) {
                    style.font_family = value.trim_matches('\'').trim_matches('"').to_string();
                }
            } else if line.starts_with("font-size:") {
                if let Some(value) = extract_css_value(line) {
                    style.font_size = value.trim_end_matches("px").parse().unwrap_or(12);
                }
            } else if line.starts_with("background-color:") || line.starts_with("background:") {
                if let Some(value) = extract_css_value(line) {
                    if value.starts_with('#') || value.starts_with("rgb") {
                        style.background_color = value;
                    }
                }
            } else if line.starts_with("color:") {
                if let Some(value) = extract_css_value(line) {
                    if value.starts_with('#') || value.starts_with("rgb") {
                        style.foreground_color = value;
                    }
                }
            } else if line.starts_with("border-radius:") {
                if let Some(value) = extract_css_value(line) {
                    style.border_radius = value.trim_end_matches("px").parse().unwrap_or(0);
                }
            } else if line.starts_with("padding:") {
                if let Some(value) = extract_css_value(line) {
                    style.padding = value.split_whitespace()
                        .next()
                        .and_then(|v| v.trim_end_matches("px").parse().ok())
                        .unwrap_or(0);
                }
            } else if line.starts_with("margin:") {
                if let Some(value) = extract_css_value(line) {
                    style.margin = value.split_whitespace()
                        .next()
                        .and_then(|v| v.trim_end_matches("px").parse().ok())
                        .unwrap_or(0);
                }
            }
        }
    }

    style
}

fn extract_css_value(line: &str) -> Option<String> {
    line.split(':')
        .nth(1)
        .map(|v| v.trim().trim_end_matches(';').trim().to_string())
}

fn strip_jsonc_comments(content: &str) -> String {
    let mut result = String::new();
    let mut in_string = false;
    let mut in_line_comment = false;
    let mut in_block_comment = false;
    let mut chars = content.chars().peekable();

    while let Some(c) = chars.next() {
        if in_line_comment {
            if c == '\n' {
                in_line_comment = false;
                result.push(c);
            }
            continue;
        }

        if in_block_comment {
            if c == '*' && chars.peek() == Some(&'/') {
                chars.next();
                in_block_comment = false;
            }
            continue;
        }

        if c == '"' && !in_block_comment && !in_line_comment {
            in_string = !in_string;
            result.push(c);
            continue;
        }

        if !in_string {
            if c == '/' {
                if chars.peek() == Some(&'/') {
                    chars.next();
                    in_line_comment = true;
                    continue;
                } else if chars.peek() == Some(&'*') {
                    chars.next();
                    in_block_comment = true;
                    continue;
                }
            }
        }

        result.push(c);
    }

    result
}

/// Generate Waybar style.css content
pub fn generate_style_content(style: &WaybarStyle) -> String {
    format!(
        r#"/* HyprPanel Generated Waybar Style */

* {{
  font-family: '{}';
  font-size: {}px;
  background-color: {};
  color: {};
  border: none;
  border-radius: {}px;
  padding: {}px;
  margin: {}px;
  min-height: 0;
}}

.modules-left {{
  margin-left: 8px;
}}

.modules-right {{
  margin-right: 8px;
}}

#workspaces button {{
  all: initial;
  padding: 0 6px;
  margin: 0 1.5px;
  min-width: 9px;
  color: {};
  font-family: '{}';
  font-size: {}px;
}}

#workspaces button.active {{
  color: {};
}}

#workspaces button.empty {{
  opacity: 0.5;
}}

#clock, #battery, #cpu, #network, #pulseaudio, #bluetooth, #tray {{
  margin: 0 8px;
}}

tooltip {{
  background-color: {};
  color: {};
  border-radius: 8px;
  padding: 8px;
}}
"#,
        style.font_family,
        style.font_size,
        style.background_color,
        style.foreground_color,
        style.border_radius,
        style.padding,
        style.margin,
        style.foreground_color,
        style.font_family,
        style.font_size,
        style.foreground_color,
        style.background_color,
        style.foreground_color,
    )
}

/// Write Waybar style to file
pub fn write_style(style: &WaybarStyle) -> Result<(), String> {
    let content = generate_style_content(style);
    let path = get_style_file();

    fs::write(&path, content).map_err(|e| format!("Failed to write Waybar style: {}", e))
}

/// Reload Waybar
pub fn reload_waybar() -> Result<(), String> {
    // Kill and restart waybar
    let _ = std::process::Command::new("pkill")
        .arg("waybar")
        .output();

    std::process::Command::new("waybar")
        .spawn()
        .map_err(|e| format!("Failed to restart Waybar: {}", e))?;

    Ok(())
}
