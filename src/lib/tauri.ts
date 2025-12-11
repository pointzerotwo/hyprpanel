import { invoke } from "@tauri-apps/api/core";

// ============ Hyprland Types ============

export interface AnimationsConfig {
  enabled: boolean;
  speed: number;
  curve: string;
  windows_speed: number;
  fade_speed: number;
  workspaces_speed: number;
}

export interface DecorationsConfig {
  rounding: number;
  opacity: number;
  shadow: boolean;
  shadow_range: number;
  shadow_offset: [number, number];
}

export interface GapsConfig {
  inner: number;
  outer: number;
}

export interface BlurConfig {
  enabled: boolean;
  size: number;
  passes: number;
  noise: number;
  contrast: number;
  brightness: number;
  special: boolean;  // Required for layer surfaces like waybar
}

export interface HyprlandConfig {
  animations: AnimationsConfig;
  decorations: DecorationsConfig;
  gaps: GapsConfig;
  blur: BlurConfig;
}

// ============ Waybar Types ============

export interface WaybarStyle {
  font_family: string;
  font_size: number;
  background_color: string;
  foreground_color: string;
  border_radius: number;
  padding: number;
  margin: number;
}

// ============ Mako Types ============

export interface MakoConfig {
  background_color: string;
  text_color: string;
  border_color: string;
  border_size: number;
  border_radius: number;
  width: number;
  height: number;
  margin: number;
  padding: number;
  font: string;
  default_timeout: number;
  anchor: string;
}

// ============ Hyprland Commands ============

export async function loadConfig(): Promise<HyprlandConfig> {
  return invoke("load_config");
}

export async function saveConfig(config: HyprlandConfig): Promise<void> {
  return invoke("save_config", { config });
}

export async function applyConfig(config: HyprlandConfig): Promise<void> {
  return invoke("apply_config", { config });
}

// ============ Waybar Commands ============

export async function loadWaybarStyle(): Promise<WaybarStyle> {
  return invoke("load_waybar_style");
}

export async function applyWaybarStyle(style: WaybarStyle): Promise<void> {
  return invoke("apply_waybar_style", { style });
}

// ============ Mako Commands ============

export async function loadMakoConfig(): Promise<MakoConfig> {
  return invoke("load_mako_config");
}

export async function applyMakoConfig(config: MakoConfig): Promise<void> {
  return invoke("apply_mako_config", { config });
}

// ============ Backup Commands ============

export async function createBackup(): Promise<string> {
  return invoke("create_backup");
}

export async function listBackups(): Promise<string[]> {
  return invoke("list_backups");
}

export async function restoreBackup(timestamp: string): Promise<void> {
  return invoke("restore_backup", { timestamp });
}

// ============ Export/Import Commands ============

export async function exportConfig(config: HyprlandConfig, path: string): Promise<void> {
  return invoke("export_config", { config, path });
}

export async function importConfig(path: string): Promise<HyprlandConfig> {
  return invoke("import_config", { path });
}

export async function exportFullRice(path: string): Promise<void> {
  return invoke("export_full_rice", { path });
}

export async function importFullRice(path: string): Promise<{
  hyprland: HyprlandConfig;
  waybar_style: WaybarStyle;
  mako: MakoConfig;
}> {
  return invoke("import_full_rice", { path });
}

// ============ Converters ============

export function toBackendHyprlandConfig(frontendConfig: any): HyprlandConfig {
  return {
    animations: {
      enabled: frontendConfig.animations.enabled,
      speed: frontendConfig.animations.speed,
      curve: frontendConfig.animations.curve,
      windows_speed: frontendConfig.animations.windowsSpeed,
      fade_speed: frontendConfig.animations.fadeSpeed,
      workspaces_speed: frontendConfig.animations.workspacesSpeed,
    },
    decorations: {
      rounding: frontendConfig.decorations.rounding,
      opacity: frontendConfig.decorations.opacity,
      shadow: frontendConfig.decorations.shadow,
      shadow_range: frontendConfig.decorations.shadowRange,
      shadow_offset: frontendConfig.decorations.shadowOffset,
    },
    gaps: {
      inner: frontendConfig.gaps.inner,
      outer: frontendConfig.gaps.outer,
    },
    blur: {
      enabled: frontendConfig.blur.enabled,
      size: frontendConfig.blur.size,
      passes: frontendConfig.blur.passes,
      noise: frontendConfig.blur.noise,
      contrast: frontendConfig.blur.contrast,
      brightness: frontendConfig.blur.brightness,
      special: frontendConfig.blur.special ?? true,  // Default to true for waybar
    },
  };
}

export function toFrontendHyprlandConfig(backendConfig: HyprlandConfig): any {
  return {
    animations: {
      enabled: backendConfig.animations.enabled,
      speed: backendConfig.animations.speed,
      curve: backendConfig.animations.curve,
      windowsSpeed: backendConfig.animations.windows_speed,
      fadeSpeed: backendConfig.animations.fade_speed,
      workspacesSpeed: backendConfig.animations.workspaces_speed,
    },
    decorations: {
      rounding: backendConfig.decorations.rounding,
      opacity: backendConfig.decorations.opacity,
      shadow: backendConfig.decorations.shadow,
      shadowRange: backendConfig.decorations.shadow_range,
      shadowOffset: backendConfig.decorations.shadow_offset,
    },
    gaps: {
      inner: backendConfig.gaps.inner,
      outer: backendConfig.gaps.outer,
    },
    blur: {
      enabled: backendConfig.blur.enabled,
      size: backendConfig.blur.size,
      passes: backendConfig.blur.passes,
      noise: backendConfig.blur.noise,
      contrast: backendConfig.blur.contrast,
      brightness: backendConfig.blur.brightness,
      special: backendConfig.blur.special ?? true,
    },
  };
}

export function toBackendWaybarStyle(frontendStyle: any): WaybarStyle {
  return {
    font_family: frontendStyle.fontFamily,
    font_size: frontendStyle.fontSize,
    background_color: frontendStyle.backgroundColor,
    foreground_color: frontendStyle.foregroundColor,
    border_radius: frontendStyle.borderRadius,
    padding: frontendStyle.padding,
    margin: frontendStyle.margin,
  };
}

export function toFrontendWaybarStyle(backendStyle: WaybarStyle): any {
  return {
    fontFamily: backendStyle.font_family,
    fontSize: backendStyle.font_size,
    backgroundColor: backendStyle.background_color,
    foregroundColor: backendStyle.foreground_color,
    borderRadius: backendStyle.border_radius,
    padding: backendStyle.padding,
    margin: backendStyle.margin,
  };
}

export function toBackendMakoConfig(frontendConfig: any): MakoConfig {
  return {
    background_color: frontendConfig.backgroundColor,
    text_color: frontendConfig.textColor,
    border_color: frontendConfig.borderColor,
    border_size: frontendConfig.borderSize,
    border_radius: frontendConfig.borderRadius,
    width: frontendConfig.width,
    height: frontendConfig.height,
    margin: frontendConfig.margin,
    padding: frontendConfig.padding,
    font: frontendConfig.font,
    default_timeout: frontendConfig.defaultTimeout,
    anchor: frontendConfig.anchor,
  };
}

export function toFrontendMakoConfig(backendConfig: MakoConfig): any {
  return {
    backgroundColor: backendConfig.background_color,
    textColor: backendConfig.text_color,
    borderColor: backendConfig.border_color,
    borderSize: backendConfig.border_size,
    borderRadius: backendConfig.border_radius,
    width: backendConfig.width,
    height: backendConfig.height,
    margin: backendConfig.margin,
    padding: backendConfig.padding,
    font: backendConfig.font,
    defaultTimeout: backendConfig.default_timeout,
    anchor: backendConfig.anchor,
  };
}

// ============ Marketplace Types ============

export interface ThemeManifest {
  id: string;
  name: string;
  author: string;
  version: string;
  description: string;
  screenshots: string[];
  apps: string[];
  tags: string[];
  downloads: number;
  stars: number;
  repo_url: string;
}

export interface ThemeBundle {
  manifest: ThemeManifest;
  hyprland?: HyprlandConfig;
  waybar_style?: WaybarStyle;
  mako?: MakoConfig;
}

// ============ Marketplace Commands ============

export async function fetchMarketplaceThemes(): Promise<ThemeManifest[]> {
  return invoke("fetch_marketplace_themes");
}

export async function fetchThemeBundle(themeId: string): Promise<ThemeBundle> {
  return invoke("fetch_theme_bundle", { themeId });
}

export async function installTheme(themeId: string): Promise<void> {
  return invoke("install_theme", { themeId });
}

// ============ Wallpaper Types ============

export interface WallpaperInfo {
  path: string;
  name: string;
}

// ============ Wallpaper Commands ============

export async function listWallpapers(): Promise<WallpaperInfo[]> {
  return invoke("list_wallpapers");
}

export async function getCurrentWallpaper(): Promise<string> {
  return invoke("get_current_wallpaper");
}

export async function setWallpaper(path: string): Promise<void> {
  return invoke("set_wallpaper", { path });
}

// ============ Kitty Types ============

export interface KittyConfig {
  font_family: string;
  font_size: number;
  background_color: string;
  foreground_color: string;
  cursor_color: string;
  selection_background: string;
  selection_foreground: string;
  background_opacity: number;
  window_padding_width: number;
}

// ============ Kitty Commands ============

export async function loadKittyConfig(): Promise<KittyConfig> {
  return invoke("load_kitty_config");
}

export async function applyKittyConfig(config: KittyConfig): Promise<void> {
  return invoke("apply_kitty_config", { config });
}

// ============ Kitty Converters ============

export function toBackendKittyConfig(frontendConfig: any): KittyConfig {
  return {
    font_family: frontendConfig.fontFamily,
    font_size: frontendConfig.fontSize,
    background_color: frontendConfig.backgroundColor,
    foreground_color: frontendConfig.foregroundColor,
    cursor_color: frontendConfig.cursorColor,
    selection_background: frontendConfig.selectionBackground,
    selection_foreground: frontendConfig.selectionForeground,
    background_opacity: frontendConfig.backgroundOpacity,
    window_padding_width: frontendConfig.windowPaddingWidth,
  };
}

export function toFrontendKittyConfig(backendConfig: KittyConfig): any {
  return {
    fontFamily: backendConfig.font_family,
    fontSize: backendConfig.font_size,
    backgroundColor: backendConfig.background_color,
    foregroundColor: backendConfig.foreground_color,
    cursorColor: backendConfig.cursor_color,
    selectionBackground: backendConfig.selection_background,
    selectionForeground: backendConfig.selection_foreground,
    backgroundOpacity: backendConfig.background_opacity,
    windowPaddingWidth: backendConfig.window_padding_width,
  };
}

// ============ Profile Types ============

export interface RiceProfile {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
  wallpaper_path: string | null;
  hyprland: HyprlandConfig;
  waybar_style: WaybarStyle;
  mako: MakoConfig;
  kitty: KittyConfig;
}

export interface ProfileMetadata {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

// ============ Profile Commands ============

export async function listProfiles(): Promise<ProfileMetadata[]> {
  return invoke("list_profiles");
}

export async function loadProfile(id: string): Promise<RiceProfile> {
  return invoke("load_profile", { id });
}

export async function saveProfile(name: string): Promise<string> {
  return invoke("save_profile", { name });
}

export async function updateProfile(id: string): Promise<void> {
  return invoke("update_profile", { id });
}

export async function deleteProfile(id: string): Promise<void> {
  return invoke("delete_profile", { id });
}

export async function applyProfile(id: string): Promise<void> {
  return invoke("apply_profile", { id });
}

export async function renameProfile(id: string, newName: string): Promise<void> {
  return invoke("rename_profile", { id, newName });
}

export async function getActiveProfileId(): Promise<string | null> {
  return invoke("get_active_profile_id");
}

// ============ Settings Types ============

export interface ConfigPaths {
  hyprland_looknfeel: string;
  waybar_style: string;
  waybar_config: string;
  mako_config: string;
  kitty_config: string;
}

export interface AppSettings {
  config_paths: ConfigPaths;
  auto_apply: boolean;
  create_backups: boolean;
  wallpaper_directories: string[];
}

// ============ Settings Commands ============

export async function loadSettings(): Promise<AppSettings> {
  return invoke("load_settings");
}

export async function saveSettings(appSettings: AppSettings): Promise<void> {
  return invoke("save_settings", { appSettings });
}

export async function resetSettings(): Promise<AppSettings> {
  return invoke("reset_settings");
}
