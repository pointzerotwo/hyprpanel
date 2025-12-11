pub mod hyprland;
pub mod waybar;
pub mod mako;
pub mod kitty;

use serde::{Deserialize, Serialize};

// Re-export for convenience
pub use waybar::{WaybarConfig, WaybarStyle};
pub use mako::MakoConfig;
pub use kitty::KittyConfig;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AnimationsConfig {
    pub enabled: bool,
    pub speed: f64,
    pub curve: String,
    pub windows_speed: f64,
    pub fade_speed: f64,
    pub workspaces_speed: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DecorationsConfig {
    pub rounding: i32,
    pub opacity: f64,
    pub shadow: bool,
    pub shadow_range: i32,
    pub shadow_offset: (i32, i32),
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GapsConfig {
    pub inner: i32,
    pub outer: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BlurConfig {
    pub enabled: bool,
    pub size: i32,
    pub passes: i32,
    pub noise: f64,
    pub contrast: f64,
    pub brightness: f64,
    pub special: bool,  // Required for layer surfaces like waybar
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HyprlandConfig {
    pub animations: AnimationsConfig,
    pub decorations: DecorationsConfig,
    pub gaps: GapsConfig,
    pub blur: BlurConfig,
}

impl Default for HyprlandConfig {
    fn default() -> Self {
        Self {
            animations: AnimationsConfig {
                enabled: true,
                speed: 7.0,
                curve: "default".to_string(),
                windows_speed: 7.0,
                fade_speed: 7.0,
                workspaces_speed: 6.0,
            },
            decorations: DecorationsConfig {
                rounding: 10,
                opacity: 1.0,
                shadow: true,
                shadow_range: 4,
                shadow_offset: (1, 1),
            },
            gaps: GapsConfig {
                inner: 5,
                outer: 20,
            },
            blur: BlurConfig {
                enabled: true,
                size: 8,
                passes: 1,
                noise: 0.0117,
                contrast: 0.8916,
                brightness: 0.8172,
                special: true,  // Needed for waybar and other layer surfaces
            },
        }
    }
}

impl DecorationsConfig {
    pub fn validate(&mut self) {
        self.rounding = self.rounding.clamp(0, 50);
        self.opacity = self.opacity.clamp(0.0, 1.0);
        self.shadow_range = self.shadow_range.clamp(0, 100);
    }
}

impl GapsConfig {
    pub fn validate(&mut self) {
        self.inner = self.inner.clamp(0, 100);
        self.outer = self.outer.clamp(0, 100);
    }
}

impl BlurConfig {
    pub fn validate(&mut self) {
        self.size = self.size.clamp(1, 20);
        self.passes = self.passes.clamp(1, 10);
        self.noise = self.noise.clamp(0.0, 1.0);
        self.contrast = self.contrast.clamp(0.0, 2.0);
        self.brightness = self.brightness.clamp(0.0, 2.0);
    }
}

impl HyprlandConfig {
    pub fn validate(&mut self) {
        self.decorations.validate();
        self.gaps.validate();
        self.blur.validate();
    }
}
