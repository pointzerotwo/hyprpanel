use crate::config::{hyprland, waybar, mako, kitty, HyprlandConfig, WaybarStyle, MakoConfig, KittyConfig};
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;
use uuid::Uuid;
use chrono::Utc;

#[derive(Serialize, Deserialize, Clone)]
pub struct RiceProfile {
    pub id: String,
    pub name: String,
    pub created_at: String,
    pub updated_at: String,
    pub wallpaper_path: Option<String>,
    pub hyprland: HyprlandConfig,
    pub waybar_style: WaybarStyle,
    pub mako: MakoConfig,
    pub kitty: KittyConfig,
}

#[derive(Serialize, Deserialize, Clone)]
pub struct ProfileMetadata {
    pub id: String,
    pub name: String,
    pub created_at: String,
    pub updated_at: String,
}

fn get_profiles_dir() -> PathBuf {
    let home = std::env::var("HOME").expect("HOME not set");
    PathBuf::from(home).join(".config/hyprpanel/profiles")
}

fn get_active_profile_file() -> PathBuf {
    let home = std::env::var("HOME").expect("HOME not set");
    PathBuf::from(home).join(".config/hyprpanel/active_profile")
}

fn ensure_profiles_dir() -> Result<PathBuf, String> {
    let dir = get_profiles_dir();
    fs::create_dir_all(&dir).map_err(|e| format!("Failed to create profiles dir: {}", e))?;
    Ok(dir)
}

pub fn list_profiles() -> Result<Vec<ProfileMetadata>, String> {
    let dir = get_profiles_dir();
    if !dir.exists() {
        return Ok(vec![]);
    }

    let mut profiles: Vec<ProfileMetadata> = fs::read_dir(&dir)
        .map_err(|e| format!("Failed to read profiles dir: {}", e))?
        .filter_map(|entry| {
            let entry = entry.ok()?;
            let path = entry.path();
            if path.extension()?.to_str()? != "json" {
                return None;
            }
            let content = fs::read_to_string(&path).ok()?;
            let profile: RiceProfile = serde_json::from_str(&content).ok()?;
            Some(ProfileMetadata {
                id: profile.id,
                name: profile.name,
                created_at: profile.created_at,
                updated_at: profile.updated_at,
            })
        })
        .collect();

    profiles.sort_by(|a, b| b.updated_at.cmp(&a.updated_at));
    Ok(profiles)
}

pub fn load_profile(id: &str) -> Result<RiceProfile, String> {
    let path = get_profiles_dir().join(format!("{}.json", id));
    if !path.exists() {
        return Err(format!("Profile '{}' not found", id));
    }
    let content = fs::read_to_string(&path)
        .map_err(|e| format!("Failed to read profile: {}", e))?;
    serde_json::from_str(&content)
        .map_err(|e| format!("Failed to parse profile: {}", e))
}

pub fn save_profile(name: &str) -> Result<String, String> {
    ensure_profiles_dir()?;

    let id = Uuid::new_v4().to_string();
    let now = Utc::now().to_rfc3339();

    // Get current wallpaper
    let wallpaper_path = crate::get_current_wallpaper().ok();

    let profile = RiceProfile {
        id: id.clone(),
        name: name.to_string(),
        created_at: now.clone(),
        updated_at: now,
        wallpaper_path,
        hyprland: hyprland::parse_hyprland_config(),
        waybar_style: waybar::parse_waybar_style(),
        mako: mako::parse_mako_config(),
        kitty: kitty::parse_kitty_config(),
    };

    let path = get_profiles_dir().join(format!("{}.json", id));
    let content = serde_json::to_string_pretty(&profile)
        .map_err(|e| format!("Failed to serialize profile: {}", e))?;
    fs::write(&path, content)
        .map_err(|e| format!("Failed to write profile: {}", e))?;

    Ok(id)
}

pub fn update_profile(id: &str) -> Result<(), String> {
    let mut profile = load_profile(id)?;

    profile.updated_at = Utc::now().to_rfc3339();
    profile.wallpaper_path = crate::get_current_wallpaper().ok();
    profile.hyprland = hyprland::parse_hyprland_config();
    profile.waybar_style = waybar::parse_waybar_style();
    profile.mako = mako::parse_mako_config();
    profile.kitty = kitty::parse_kitty_config();

    let path = get_profiles_dir().join(format!("{}.json", id));
    let content = serde_json::to_string_pretty(&profile)
        .map_err(|e| format!("Failed to serialize profile: {}", e))?;
    fs::write(&path, content)
        .map_err(|e| format!("Failed to write profile: {}", e))
}

pub fn delete_profile(id: &str) -> Result<(), String> {
    let path = get_profiles_dir().join(format!("{}.json", id));
    if !path.exists() {
        return Err(format!("Profile '{}' not found", id));
    }
    fs::remove_file(&path)
        .map_err(|e| format!("Failed to delete profile: {}", e))?;

    // Clear active profile if it was the deleted one
    if get_active_profile_id().ok().flatten() == Some(id.to_string()) {
        let _ = fs::remove_file(get_active_profile_file());
    }

    Ok(())
}

pub fn apply_profile(id: &str) -> Result<(), String> {
    let profile = load_profile(id)?;

    // Create backup first
    crate::create_backup()?;

    // Apply all configs
    hyprland::write_config(&profile.hyprland)?;
    waybar::write_style(&profile.waybar_style)?;
    mako::write_config(&profile.mako)?;
    kitty::write_config(&profile.kitty)?;

    // Apply wallpaper if set
    if let Some(ref wallpaper) = profile.wallpaper_path {
        let _ = crate::set_wallpaper(wallpaper.clone());
    }

    // Reload all apps
    hyprland::reload_hyprland()?;
    let _ = waybar::reload_waybar();
    let _ = mako::reload_mako();
    let _ = kitty::reload_kitty();

    // Save active profile ID
    let _ = fs::write(get_active_profile_file(), id);

    Ok(())
}

pub fn rename_profile(id: &str, new_name: &str) -> Result<(), String> {
    let mut profile = load_profile(id)?;
    profile.name = new_name.to_string();
    profile.updated_at = Utc::now().to_rfc3339();

    let path = get_profiles_dir().join(format!("{}.json", id));
    let content = serde_json::to_string_pretty(&profile)
        .map_err(|e| format!("Failed to serialize profile: {}", e))?;
    fs::write(&path, content)
        .map_err(|e| format!("Failed to write profile: {}", e))
}

pub fn get_active_profile_id() -> Result<Option<String>, String> {
    let path = get_active_profile_file();
    if !path.exists() {
        return Ok(None);
    }
    let id = fs::read_to_string(&path)
        .map_err(|e| format!("Failed to read active profile: {}", e))?;
    let id = id.trim().to_string();

    // Verify the profile still exists
    let profile_path = get_profiles_dir().join(format!("{}.json", id));
    if profile_path.exists() {
        Ok(Some(id))
    } else {
        let _ = fs::remove_file(&path);
        Ok(None)
    }
}
