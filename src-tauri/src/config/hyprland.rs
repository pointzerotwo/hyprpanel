use super::{AnimationsConfig, BlurConfig, DecorationsConfig, GapsConfig, HyprlandConfig};
use std::collections::HashMap;
use std::fs;
use std::path::PathBuf;

pub fn get_config_path() -> PathBuf {
    let home = std::env::var("HOME").expect("HOME not set");
    PathBuf::from(home).join(".config/hypr")
}

pub fn get_looknfeel_path() -> PathBuf {
    get_config_path().join("looknfeel.conf")
}

/// Parse a Hyprland config file and extract key-value pairs
pub fn parse_config_file(path: &PathBuf) -> HashMap<String, String> {
    let mut config = HashMap::new();

    if let Ok(content) = fs::read_to_string(path) {
        for line in content.lines() {
            let line = line.trim();

            // Skip comments and empty lines
            if line.is_empty() || line.starts_with('#') {
                continue;
            }

            // Handle section blocks like "decoration { ... }"
            // For now, we'll handle flat key=value pairs

            if let Some((key, value)) = line.split_once('=') {
                let key = key.trim().to_string();
                let value = value.trim().to_string();
                config.insert(key, value);
            }
        }
    }

    config
}

/// Parse Hyprland decoration section
fn parse_decoration(lines: &[&str]) -> DecorationsConfig {
    let mut config = DecorationsConfig {
        rounding: 10,
        opacity: 1.0,
        shadow: true,
        shadow_range: 4,
        shadow_offset: (1, 1),
    };

    let mut in_shadow_block = false;

    for line in lines {
        let line = line.trim();

        // Handle shadow block start (Hyprland 0.45+ syntax)
        if line.starts_with("shadow") && line.contains('{') {
            in_shadow_block = true;
            continue;
        }

        // Handle shadow block end
        if in_shadow_block && line.contains('}') {
            in_shadow_block = false;
            continue;
        }

        if let Some((key, value)) = line.split_once('=') {
            let key = key.trim();
            let value = value.trim();

            if in_shadow_block {
                // Parse shadow block properties (new syntax)
                match key {
                    "enabled" => config.shadow = value == "true" || value == "yes" || value == "1",
                    "range" => config.shadow_range = value.parse().unwrap_or(4),
                    "offset" => {
                        let parts: Vec<&str> = value.split_whitespace().collect();
                        if parts.len() >= 2 {
                            config.shadow_offset = (
                                parts[0].parse().unwrap_or(1),
                                parts[1].parse().unwrap_or(1),
                            );
                        }
                    }
                    _ => {}
                }
            } else {
                // Parse decoration properties (including old shadow syntax for backwards compat)
                match key {
                    "rounding" => config.rounding = value.parse().unwrap_or(10),
                    "active_opacity" | "opacity" => config.opacity = value.parse().unwrap_or(1.0),
                    // Old syntax (pre-0.45) - keep for reading old configs
                    "drop_shadow" => config.shadow = value == "true" || value == "yes" || value == "1",
                    "shadow_range" => config.shadow_range = value.parse().unwrap_or(4),
                    "shadow_offset" => {
                        let parts: Vec<&str> = value.split_whitespace().collect();
                        if parts.len() >= 2 {
                            config.shadow_offset = (
                                parts[0].parse().unwrap_or(1),
                                parts[1].parse().unwrap_or(1),
                            );
                        }
                    }
                    _ => {}
                }
            }
        }
    }

    config
}

/// Parse Hyprland animations section
fn parse_animations(lines: &[&str]) -> AnimationsConfig {
    let mut config = AnimationsConfig {
        enabled: true,
        speed: 7.0,
        curve: "default".to_string(),
        windows_speed: 7.0,
        fade_speed: 7.0,
        workspaces_speed: 6.0,
    };

    for line in lines {
        let line = line.trim();
        if let Some((key, value)) = line.split_once('=') {
            let key = key.trim();
            let value = value.trim();

            match key {
                "enabled" => config.enabled = value == "true" || value == "yes" || value == "1",
                _ => {}
            }
        }

        // Parse animation definitions like "animation = windows, 1, 7, default"
        if line.starts_with("animation") {
            if let Some((_, value)) = line.split_once('=') {
                let parts: Vec<&str> = value.split(',').map(|s| s.trim()).collect();
                if parts.len() >= 4 {
                    let anim_type = parts[0];
                    let speed: f64 = parts[2].parse().unwrap_or(7.0);
                    let curve = parts[3].to_string();

                    match anim_type {
                        "windows" => {
                            config.windows_speed = speed;
                            config.curve = curve;
                        }
                        "fade" => config.fade_speed = speed,
                        "workspaces" => config.workspaces_speed = speed,
                        "global" => config.speed = speed,
                        _ => {}
                    }
                }
            }
        }
    }

    config
}

/// Parse Hyprland general section for gaps
fn parse_general(lines: &[&str]) -> GapsConfig {
    let mut config = GapsConfig { inner: 5, outer: 20 };

    for line in lines {
        let line = line.trim();
        if let Some((key, value)) = line.split_once('=') {
            let key = key.trim();
            let value = value.trim();

            match key {
                "gaps_in" => config.inner = value.parse().unwrap_or(5),
                "gaps_out" => config.outer = value.parse().unwrap_or(20),
                _ => {}
            }
        }
    }

    config
}

/// Parse Hyprland blur section
fn parse_blur(lines: &[&str]) -> BlurConfig {
    let mut config = BlurConfig {
        enabled: true,
        size: 8,
        passes: 1,
        noise: 0.0117,
        contrast: 0.8916,
        brightness: 0.8172,
        special: true,  // Default to true for waybar compatibility
    };

    for line in lines {
        let line = line.trim();
        if let Some((key, value)) = line.split_once('=') {
            let key = key.trim();
            let value = value.trim();

            match key {
                "enabled" => config.enabled = value == "true" || value == "yes" || value == "1",
                "size" => config.size = value.parse().unwrap_or(8),
                "passes" => config.passes = value.parse().unwrap_or(1),
                "noise" => config.noise = value.parse().unwrap_or(0.0117),
                "contrast" => config.contrast = value.parse().unwrap_or(0.8916),
                "brightness" => config.brightness = value.parse().unwrap_or(0.8172),
                "special" => config.special = value == "true" || value == "yes" || value == "1",
                _ => {}
            }
        }
    }

    config
}

/// Parse the full Hyprland config
pub fn parse_hyprland_config() -> HyprlandConfig {
    let looknfeel_path = get_looknfeel_path();
    let mut config = HyprlandConfig::default();

    if let Ok(content) = fs::read_to_string(&looknfeel_path) {
        let lines: Vec<&str> = content.lines().collect();
        let mut current_section: Option<&str> = None;
        let mut section_lines: Vec<&str> = Vec::new();

        for line in &lines {
            let line = line.trim();

            // Detect section start
            if line.contains('{') {
                if line.starts_with("decoration") {
                    current_section = Some("decoration");
                } else if line.starts_with("animations") {
                    current_section = Some("animations");
                } else if line.starts_with("general") {
                    current_section = Some("general");
                } else if line.starts_with("blur") {
                    current_section = Some("blur");
                }
                section_lines.clear();
                continue;
            }

            // Detect section end
            if line.contains('}') {
                if let Some(section) = current_section {
                    match section {
                        "decoration" => config.decorations = parse_decoration(&section_lines),
                        "animations" => config.animations = parse_animations(&section_lines),
                        "general" => config.gaps = parse_general(&section_lines),
                        "blur" => config.blur = parse_blur(&section_lines),
                        _ => {}
                    }
                }
                current_section = None;
                section_lines.clear();
                continue;
            }

            if current_section.is_some() {
                section_lines.push(line);
            }
        }
    }

    config
}

/// Generate Hyprland config content from our config struct
pub fn generate_config_content(config: &HyprlandConfig) -> String {
    let mut output = String::new();

    output.push_str("# HyprPanel Generated Config\n");
    output.push_str("# DO NOT EDIT MANUALLY - Use HyprPanel to modify\n\n");

    // General section (gaps)
    output.push_str("general {\n");
    output.push_str(&format!("    gaps_in = {}\n", config.gaps.inner));
    output.push_str(&format!("    gaps_out = {}\n", config.gaps.outer));
    output.push_str("}\n\n");

    // Decoration section
    output.push_str("decoration {\n");
    output.push_str(&format!("    rounding = {}\n", config.decorations.rounding));
    output.push_str(&format!("    active_opacity = {:.2}\n", config.decorations.opacity));
    output.push_str(&format!("    inactive_opacity = {:.2}\n", config.decorations.opacity));
    // Shadow block (Hyprland 0.45+ syntax)
    output.push_str("    shadow {\n");
    output.push_str(&format!(
        "        enabled = {}\n",
        if config.decorations.shadow { "true" } else { "false" }
    ));
    output.push_str(&format!("        range = {}\n", config.decorations.shadow_range));
    output.push_str(&format!(
        "        offset = {} {}\n",
        config.decorations.shadow_offset.0, config.decorations.shadow_offset.1
    ));
    output.push_str("    }\n");
    output.push_str("\n");

    // Blur subsection
    output.push_str("    blur {\n");
    output.push_str(&format!(
        "        enabled = {}\n",
        if config.blur.enabled { "true" } else { "false" }
    ));
    output.push_str(&format!("        size = {}\n", config.blur.size));
    output.push_str(&format!("        passes = {}\n", config.blur.passes));
    output.push_str(&format!("        noise = {:.4}\n", config.blur.noise));
    output.push_str(&format!("        contrast = {:.4}\n", config.blur.contrast));
    output.push_str(&format!("        brightness = {:.4}\n", config.blur.brightness));
    output.push_str(&format!(
        "        special = {}\n",
        if config.blur.special { "true" } else { "false" }
    ));
    output.push_str("    }\n");
    output.push_str("}\n\n");

    // Animations section
    output.push_str("animations {\n");
    output.push_str(&format!(
        "    enabled = {}\n",
        if config.animations.enabled { "true" } else { "false" }
    ));
    output.push_str(&format!(
        "    animation = windows, 1, {}, {}\n",
        config.animations.windows_speed, config.animations.curve
    ));
    output.push_str(&format!(
        "    animation = fade, 1, {}, default\n",
        config.animations.fade_speed
    ));
    output.push_str(&format!(
        "    animation = workspaces, 1, {}, default\n",
        config.animations.workspaces_speed
    ));
    output.push_str("}\n");

    output
}

/// Write config to file
pub fn write_config(config: &HyprlandConfig) -> Result<(), String> {
    let mut validated = config.clone();
    validated.validate();

    let content = generate_config_content(&validated);
    let path = get_looknfeel_path();

    fs::write(&path, content).map_err(|e| format!("Failed to write config: {}", e))
}

/// Reload Hyprland configuration
pub fn reload_hyprland() -> Result<(), String> {
    let output = std::process::Command::new("hyprctl")
        .arg("reload")
        .output()
        .map_err(|e| format!("Failed to run hyprctl: {}", e))?;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        let stdout = String::from_utf8_lossy(&output.stdout);
        return Err(format!("Hyprland reload failed: {} {}", stdout, stderr));
    }

    Ok(())
}
