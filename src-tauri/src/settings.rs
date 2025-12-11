use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;

#[derive(Serialize, Deserialize, Clone)]
pub struct ConfigPaths {
    pub hyprland_looknfeel: String,
    pub waybar_style: String,
    pub waybar_config: String,
    pub mako_config: String,
    pub kitty_config: String,
}

impl Default for ConfigPaths {
    fn default() -> Self {
        let home = std::env::var("HOME").unwrap_or_default();
        Self {
            hyprland_looknfeel: format!("{}/.config/hypr/looknfeel.conf", home),
            waybar_style: format!("{}/.config/waybar/style.css", home),
            waybar_config: format!("{}/.config/waybar/config.jsonc", home),
            mako_config: format!("{}/.config/mako/config", home),
            kitty_config: format!("{}/.config/kitty/kitty.conf", home),
        }
    }
}

#[derive(Serialize, Deserialize, Clone)]
pub struct AppSettings {
    pub config_paths: ConfigPaths,
    pub auto_apply: bool,
    pub create_backups: bool,
    pub wallpaper_directories: Vec<String>,
}

impl Default for AppSettings {
    fn default() -> Self {
        let home = std::env::var("HOME").unwrap_or_default();
        Self {
            config_paths: ConfigPaths::default(),
            auto_apply: true,
            create_backups: true,
            wallpaper_directories: vec![
                format!("{}/Pictures/Wallpapers", home),
                format!("{}/.wallpapers", home),
            ],
        }
    }
}

fn get_settings_path() -> PathBuf {
    let home = std::env::var("HOME").expect("HOME not set");
    PathBuf::from(home).join(".config/hyprpanel/settings.json")
}

fn ensure_settings_dir() -> Result<(), String> {
    let path = get_settings_path();
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("Failed to create settings dir: {}", e))?;
    }
    Ok(())
}

pub fn load_settings() -> Result<AppSettings, String> {
    let path = get_settings_path();
    if !path.exists() {
        return Ok(AppSettings::default());
    }

    let content = fs::read_to_string(&path)
        .map_err(|e| format!("Failed to read settings: {}", e))?;

    serde_json::from_str(&content)
        .map_err(|e| format!("Failed to parse settings: {}", e))
}

pub fn save_settings(settings: &AppSettings) -> Result<(), String> {
    ensure_settings_dir()?;

    let path = get_settings_path();
    let content = serde_json::to_string_pretty(settings)
        .map_err(|e| format!("Failed to serialize settings: {}", e))?;

    fs::write(&path, content)
        .map_err(|e| format!("Failed to write settings: {}", e))
}

pub fn reset_settings() -> Result<AppSettings, String> {
    let settings = AppSettings::default();
    save_settings(&settings)?;
    Ok(settings)
}
