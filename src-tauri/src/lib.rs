mod config;
mod profiles;
mod settings;

use config::{hyprland, waybar, mako, kitty, HyprlandConfig, WaybarConfig, WaybarStyle, MakoConfig, KittyConfig};
use std::fs;
use std::os::unix;
use std::path::PathBuf;

fn get_backup_dir() -> PathBuf {
    let home = std::env::var("HOME").expect("HOME not set");
    PathBuf::from(home).join(".config/hyprpanel/backups")
}

fn ensure_backup_dir() -> Result<PathBuf, String> {
    let dir = get_backup_dir();
    fs::create_dir_all(&dir).map_err(|e| format!("Failed to create backup dir: {}", e))?;
    Ok(dir)
}

// ============ Hyprland Commands ============

#[tauri::command]
fn load_config() -> Result<HyprlandConfig, String> {
    Ok(hyprland::parse_hyprland_config())
}

#[tauri::command]
fn save_config(config: HyprlandConfig) -> Result<(), String> {
    hyprland::write_config(&config)
}

#[tauri::command]
fn apply_config(config: HyprlandConfig) -> Result<(), String> {
    create_backup()?;
    hyprland::write_config(&config)?;
    hyprland::reload_hyprland()?;
    Ok(())
}

// ============ Waybar Commands ============

#[tauri::command]
fn load_waybar_config() -> Result<WaybarConfig, String> {
    Ok(waybar::parse_waybar_config())
}

#[tauri::command]
fn load_waybar_style() -> Result<WaybarStyle, String> {
    Ok(waybar::parse_waybar_style())
}

#[tauri::command]
fn apply_waybar_style(style: WaybarStyle) -> Result<(), String> {
    create_backup()?;
    waybar::write_style(&style)?;
    waybar::reload_waybar()?;
    Ok(())
}

// ============ Mako Commands ============

#[tauri::command]
fn load_mako_config() -> Result<MakoConfig, String> {
    Ok(mako::parse_mako_config())
}

#[tauri::command]
fn apply_mako_config(config: MakoConfig) -> Result<(), String> {
    create_backup()?;
    mako::write_config(&config)?;
    mako::reload_mako()?;
    Ok(())
}

// ============ Backup Commands ============

#[tauri::command]
fn create_backup() -> Result<String, String> {
    let backup_dir = ensure_backup_dir()?;
    let timestamp = chrono::Local::now().format("%Y-%m-%d_%H-%M-%S").to_string();
    let backup_path = backup_dir.join(&timestamp);

    fs::create_dir_all(&backup_path).map_err(|e| format!("Failed to create backup: {}", e))?;

    // Backup Hyprland
    let backup_hypr = backup_path.join("hypr");
    fs::create_dir_all(&backup_hypr).ok();
    let looknfeel_src = hyprland::get_looknfeel_path();
    if looknfeel_src.exists() {
        let _ = fs::copy(&looknfeel_src, backup_hypr.join("looknfeel.conf"));
    }

    // Backup Waybar
    let backup_waybar = backup_path.join("waybar");
    fs::create_dir_all(&backup_waybar).ok();
    let waybar_style = waybar::get_style_file();
    if waybar_style.exists() {
        let _ = fs::copy(&waybar_style, backup_waybar.join("style.css"));
    }
    let waybar_config = waybar::get_config_file();
    if waybar_config.exists() {
        let _ = fs::copy(&waybar_config, backup_waybar.join("config.jsonc"));
    }

    // Backup Mako
    let backup_mako = backup_path.join("mako");
    fs::create_dir_all(&backup_mako).ok();
    let mako_config = mako::get_config_path();
    if mako_config.exists() {
        let _ = fs::copy(&mako_config, backup_mako.join("config"));
    }

    Ok(timestamp)
}

#[tauri::command]
fn list_backups() -> Result<Vec<String>, String> {
    let backup_dir = get_backup_dir();

    if !backup_dir.exists() {
        return Ok(vec![]);
    }

    let mut backups: Vec<String> = fs::read_dir(&backup_dir)
        .map_err(|e| format!("Failed to read backups: {}", e))?
        .filter_map(|entry| entry.ok().and_then(|e| e.file_name().into_string().ok()))
        .collect();

    backups.sort();
    backups.reverse();

    Ok(backups)
}

#[tauri::command]
fn restore_backup(timestamp: String) -> Result<(), String> {
    let backup_dir = get_backup_dir();
    let backup_path = backup_dir.join(&timestamp);

    if !backup_path.exists() {
        return Err(format!("Backup '{}' not found", timestamp));
    }

    // Restore Hyprland
    let backup_looknfeel = backup_path.join("hypr/looknfeel.conf");
    if backup_looknfeel.exists() {
        let _ = fs::copy(&backup_looknfeel, hyprland::get_looknfeel_path());
    }

    // Restore Waybar
    let backup_waybar_style = backup_path.join("waybar/style.css");
    if backup_waybar_style.exists() {
        let _ = fs::copy(&backup_waybar_style, waybar::get_style_file());
    }

    // Restore Mako
    let backup_mako = backup_path.join("mako/config");
    if backup_mako.exists() {
        let _ = fs::copy(&backup_mako, mako::get_config_path());
    }

    // Reload all
    hyprland::reload_hyprland()?;
    let _ = waybar::reload_waybar();
    let _ = mako::reload_mako();

    Ok(())
}

// ============ Export/Import Commands ============

#[derive(serde::Serialize, serde::Deserialize)]
struct FullConfig {
    hyprland: HyprlandConfig,
    waybar_style: WaybarStyle,
    mako: MakoConfig,
}

#[tauri::command]
fn export_config(config: HyprlandConfig, path: String) -> Result<(), String> {
    let content = serde_json::to_string_pretty(&config)
        .map_err(|e| format!("Failed to serialize config: {}", e))?;
    fs::write(&path, content).map_err(|e| format!("Failed to write export: {}", e))
}

#[tauri::command]
fn import_config(path: String) -> Result<HyprlandConfig, String> {
    let content = fs::read_to_string(&path)
        .map_err(|e| format!("Failed to read import file: {}", e))?;
    serde_json::from_str(&content).map_err(|e| format!("Failed to parse import: {}", e))
}

#[tauri::command]
fn export_full_rice(path: String) -> Result<(), String> {
    let config = FullConfig {
        hyprland: hyprland::parse_hyprland_config(),
        waybar_style: waybar::parse_waybar_style(),
        mako: mako::parse_mako_config(),
    };

    let content = serde_json::to_string_pretty(&config)
        .map_err(|e| format!("Failed to serialize: {}", e))?;

    fs::write(&path, content).map_err(|e| format!("Failed to write: {}", e))
}

#[tauri::command]
fn import_full_rice(path: String) -> Result<FullConfig, String> {
    let content = fs::read_to_string(&path)
        .map_err(|e| format!("Failed to read: {}", e))?;

    serde_json::from_str(&content).map_err(|e| format!("Failed to parse: {}", e))
}

// ============ Marketplace Types ============

#[derive(serde::Serialize, serde::Deserialize, Clone)]
struct ThemeManifest {
    id: String,
    name: String,
    author: String,
    version: String,
    description: String,
    screenshots: Vec<String>,
    apps: Vec<String>,
    tags: Vec<String>,
    downloads: u32,
    stars: u32,
    repo_url: String,
}

#[derive(serde::Serialize, serde::Deserialize)]
struct ThemeBundle {
    manifest: ThemeManifest,
    hyprland: Option<HyprlandConfig>,
    waybar_style: Option<WaybarStyle>,
    mako: Option<MakoConfig>,
}

// ============ Marketplace Commands ============

#[tauri::command]
fn fetch_marketplace_themes() -> Result<Vec<ThemeManifest>, String> {
    // For now, return mock data. GitHub API integration will be added later.
    Ok(vec![
        ThemeManifest {
            id: "catppuccin-mocha".to_string(),
            name: "Catppuccin Mocha".to_string(),
            author: "catppuccin".to_string(),
            version: "1.0.0".to_string(),
            description: "Soothing pastel theme with warm colors".to_string(),
            screenshots: vec![],
            apps: vec!["hyprland".to_string(), "waybar".to_string(), "mako".to_string()],
            tags: vec!["dark".to_string(), "pastel".to_string()],
            downloads: 2453,
            stars: 892,
            repo_url: "https://github.com/catppuccin/hyprland".to_string(),
        },
        ThemeManifest {
            id: "tokyo-night".to_string(),
            name: "Tokyo Night".to_string(),
            author: "enkia".to_string(),
            version: "1.5.0".to_string(),
            description: "A clean, dark theme celebrating the lights of Tokyo at night".to_string(),
            screenshots: vec![],
            apps: vec!["hyprland".to_string(), "waybar".to_string(), "mako".to_string()],
            tags: vec!["dark".to_string(), "purple".to_string(), "cyberpunk".to_string()],
            downloads: 3241,
            stars: 1203,
            repo_url: "https://github.com/enkia/tokyo-night-hyprland".to_string(),
        },
        ThemeManifest {
            id: "dracula".to_string(),
            name: "Dracula".to_string(),
            author: "dracula".to_string(),
            version: "2.0.0".to_string(),
            description: "A dark theme famous for its purple and pink accents".to_string(),
            screenshots: vec![],
            apps: vec!["hyprland".to_string(), "waybar".to_string(), "mako".to_string()],
            tags: vec!["dark".to_string(), "purple".to_string(), "pink".to_string()],
            downloads: 4102,
            stars: 1567,
            repo_url: "https://github.com/dracula/hyprland".to_string(),
        },
    ])
}

#[tauri::command]
fn fetch_theme_bundle(theme_id: String) -> Result<ThemeBundle, String> {
    // Placeholder - would fetch from GitHub
    Err(format!("Theme '{}' not found in marketplace", theme_id))
}

#[tauri::command]
fn install_theme(theme_id: String) -> Result<(), String> {
    // Would:
    // 1. Fetch theme bundle from GitHub
    // 2. Create backup
    // 3. Apply configs
    // 4. Reload apps
    create_backup()?;
    Err(format!("GitHub API integration pending for theme '{}'", theme_id))
}

// ============ Kitty Commands ============

#[tauri::command]
fn load_kitty_config() -> Result<KittyConfig, String> {
    Ok(kitty::parse_kitty_config())
}

#[tauri::command]
fn apply_kitty_config(config: KittyConfig) -> Result<(), String> {
    create_backup()?;
    kitty::write_config(&config)?;
    kitty::reload_kitty()?;
    Ok(())
}

// ============ Wallpaper Commands ============

#[derive(serde::Serialize)]
struct WallpaperInfo {
    path: String,
    name: String,
}

// ============ Omarchy Support ============

fn get_omarchy_base_path() -> PathBuf {
    let home = std::env::var("HOME").unwrap_or_default();
    PathBuf::from(home).join(".config/omarchy")
}

fn is_omarchy_installed() -> bool {
    get_omarchy_base_path().join("current").exists()
}

fn get_omarchy_wallpaper_dirs() -> Vec<PathBuf> {
    let themes_dir = get_omarchy_base_path().join("themes");
    let mut dirs = Vec::new();

    if let Ok(entries) = fs::read_dir(&themes_dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            // Follow symlinks to get real path
            let real_path = fs::canonicalize(&path).unwrap_or(path);
            let bg_dir = real_path.join("backgrounds");
            if bg_dir.is_dir() {
                dirs.push(bg_dir);
            }
        }
    }

    dirs
}

fn get_wallpaper_dirs() -> Vec<PathBuf> {
    let home = std::env::var("HOME").unwrap_or_default();
    let mut dirs = vec![
        PathBuf::from(&home).join("Pictures/Wallpapers"),
        PathBuf::from(&home).join("Pictures/wallpapers"),
        PathBuf::from(&home).join(".wallpapers"),
        PathBuf::from(&home).join("Wallpapers"),
        PathBuf::from("/usr/share/backgrounds"),
    ];

    // Add Omarchy theme wallpaper directories
    dirs.extend(get_omarchy_wallpaper_dirs());

    dirs
}

#[tauri::command]
fn list_wallpapers() -> Result<Vec<WallpaperInfo>, String> {
    let mut wallpapers = Vec::new();
    let extensions = ["jpg", "jpeg", "png", "gif", "webp", "bmp"];

    for dir in get_wallpaper_dirs() {
        if !dir.exists() {
            continue;
        }

        if let Ok(entries) = fs::read_dir(&dir) {
            for entry in entries.flatten() {
                let path = entry.path();
                if path.is_file() {
                    if let Some(ext) = path.extension() {
                        let ext_str = ext.to_string_lossy().to_lowercase();
                        if extensions.contains(&ext_str.as_str()) {
                            let name = path.file_name()
                                .map(|n| n.to_string_lossy().to_string())
                                .unwrap_or_default();
                            wallpapers.push(WallpaperInfo {
                                path: path.to_string_lossy().to_string(),
                                name,
                            });
                        }
                    }
                }
            }
        }
    }

    wallpapers.sort_by(|a, b| a.name.cmp(&b.name));
    Ok(wallpapers)
}

#[tauri::command]
fn get_current_wallpaper() -> Result<String, String> {
    // Check Omarchy first if installed
    if is_omarchy_installed() {
        let bg_link = get_omarchy_base_path().join("current/background");
        if bg_link.exists() {
            if let Ok(target) = fs::canonicalize(&bg_link) {
                return Ok(target.to_string_lossy().to_string());
            }
        }
    }

    // Try swww query
    if let Ok(output) = std::process::Command::new("swww").args(["query"]).output() {
        if output.status.success() {
            let stdout = String::from_utf8_lossy(&output.stdout);
            // Parse swww output: "eDP-1: image: /path/to/image"
            for line in stdout.lines() {
                if let Some(path_part) = line.split("image:").nth(1) {
                    let path = path_part.trim();
                    if !path.is_empty() {
                        return Ok(path.to_string());
                    }
                }
            }
        }
    }

    Ok(String::new())
}

#[tauri::command]
fn set_wallpaper(path: String) -> Result<(), String> {
    let path_buf = PathBuf::from(&path);
    if !path_buf.exists() {
        return Err(format!("Wallpaper not found: {}", path));
    }

    // Update Omarchy symlink if installed
    if is_omarchy_installed() {
        let bg_link = get_omarchy_base_path().join("current/background");
        let _ = fs::remove_file(&bg_link);
        unix::fs::symlink(&path, &bg_link)
            .map_err(|e| format!("Failed to update Omarchy symlink: {}", e))?;
    }

    // Apply with swww (primary)
    let swww_result = std::process::Command::new("swww")
        .args(["img", &path, "--transition-type", "fade", "--transition-duration", "1"])
        .status();

    if swww_result.map(|s| s.success()).unwrap_or(false) {
        return Ok(());
    }

    // Fallback: hyprctl hyprpaper
    let hyprpaper_result = std::process::Command::new("hyprctl")
        .args(["hyprpaper", "wallpaper", &format!(",{}", path)])
        .status();

    if hyprpaper_result.map(|s| s.success()).unwrap_or(false) {
        return Ok(());
    }

    // Fallback: swaybg
    let _ = std::process::Command::new("pkill").arg("swaybg").status();
    std::process::Command::new("swaybg")
        .args(["-i", &path, "-m", "fill"])
        .spawn()
        .map_err(|e| format!("All wallpaper methods failed. Last error: {}", e))?;

    Ok(())
}

// ============ Profile Commands ============

#[tauri::command]
fn list_profiles() -> Result<Vec<profiles::ProfileMetadata>, String> {
    profiles::list_profiles()
}

#[tauri::command]
fn load_profile(id: String) -> Result<profiles::RiceProfile, String> {
    profiles::load_profile(&id)
}

#[tauri::command]
fn save_profile(name: String) -> Result<String, String> {
    profiles::save_profile(&name)
}

#[tauri::command]
fn update_profile(id: String) -> Result<(), String> {
    profiles::update_profile(&id)
}

#[tauri::command]
fn delete_profile(id: String) -> Result<(), String> {
    profiles::delete_profile(&id)
}

#[tauri::command]
fn apply_profile(id: String) -> Result<(), String> {
    profiles::apply_profile(&id)
}

#[tauri::command]
fn rename_profile(id: String, new_name: String) -> Result<(), String> {
    profiles::rename_profile(&id, &new_name)
}

#[tauri::command]
fn get_active_profile_id() -> Result<Option<String>, String> {
    profiles::get_active_profile_id()
}

// ============ Settings Commands ============

#[tauri::command]
fn load_settings() -> Result<settings::AppSettings, String> {
    settings::load_settings()
}

#[tauri::command]
fn save_settings(app_settings: settings::AppSettings) -> Result<(), String> {
    settings::save_settings(&app_settings)
}

#[tauri::command]
fn reset_settings() -> Result<settings::AppSettings, String> {
    settings::reset_settings()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            // Hyprland
            load_config,
            save_config,
            apply_config,
            // Waybar
            load_waybar_config,
            load_waybar_style,
            apply_waybar_style,
            // Mako
            load_mako_config,
            apply_mako_config,
            // Backup
            create_backup,
            list_backups,
            restore_backup,
            // Export/Import
            export_config,
            import_config,
            export_full_rice,
            import_full_rice,
            // Marketplace
            fetch_marketplace_themes,
            fetch_theme_bundle,
            install_theme,
            // Kitty
            load_kitty_config,
            apply_kitty_config,
            // Wallpaper
            list_wallpapers,
            get_current_wallpaper,
            set_wallpaper,
            // Profiles
            list_profiles,
            load_profile,
            save_profile,
            update_profile,
            delete_profile,
            apply_profile,
            rename_profile,
            get_active_profile_id,
            // Settings
            load_settings,
            save_settings,
            reset_settings,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
