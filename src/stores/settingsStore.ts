import { create } from "zustand";
import type { AppSettings, ConfigPaths } from "../lib/tauri";
import { loadSettings, saveSettings, resetSettings } from "../lib/tauri";

interface SettingsStore {
  settings: AppSettings | null;
  loading: boolean;
  error: string | null;
  hasChanges: boolean;

  fetchSettings: () => Promise<void>;
  updateConfigPaths: (paths: Partial<ConfigPaths>) => void;
  updateAutoApply: (value: boolean) => void;
  updateCreateBackups: (value: boolean) => void;
  updateWallpaperDirs: (dirs: string[]) => void;
  addWallpaperDir: (dir: string) => void;
  removeWallpaperDir: (dir: string) => void;
  save: () => Promise<void>;
  reset: () => Promise<void>;
}

const defaultSettings: AppSettings = {
  config_paths: {
    hyprland_looknfeel: "~/.config/hypr/looknfeel.conf",
    waybar_style: "~/.config/waybar/style.css",
    waybar_config: "~/.config/waybar/config.jsonc",
    mako_config: "~/.config/mako/config",
    kitty_config: "~/.config/kitty/kitty.conf",
  },
  auto_apply: true,
  create_backups: true,
  wallpaper_directories: [],
};

export const useSettingsStore = create<SettingsStore>((set, get) => ({
  settings: null,
  loading: false,
  error: null,
  hasChanges: false,

  fetchSettings: async () => {
    set({ loading: true, error: null });
    try {
      const settings = await loadSettings();
      set({ settings, loading: false, hasChanges: false });
    } catch (err) {
      set({ error: String(err), loading: false, settings: defaultSettings });
    }
  },

  updateConfigPaths: (paths) => {
    const current = get().settings;
    if (!current) return;
    set({
      settings: {
        ...current,
        config_paths: { ...current.config_paths, ...paths },
      },
      hasChanges: true,
    });
  },

  updateAutoApply: (value) => {
    const current = get().settings;
    if (!current) return;
    set({
      settings: { ...current, auto_apply: value },
      hasChanges: true,
    });
  },

  updateCreateBackups: (value) => {
    const current = get().settings;
    if (!current) return;
    set({
      settings: { ...current, create_backups: value },
      hasChanges: true,
    });
  },

  updateWallpaperDirs: (dirs) => {
    const current = get().settings;
    if (!current) return;
    set({
      settings: { ...current, wallpaper_directories: dirs },
      hasChanges: true,
    });
  },

  addWallpaperDir: (dir) => {
    const current = get().settings;
    if (!current) return;
    if (current.wallpaper_directories.includes(dir)) return;
    set({
      settings: {
        ...current,
        wallpaper_directories: [...current.wallpaper_directories, dir],
      },
      hasChanges: true,
    });
  },

  removeWallpaperDir: (dir) => {
    const current = get().settings;
    if (!current) return;
    set({
      settings: {
        ...current,
        wallpaper_directories: current.wallpaper_directories.filter((d) => d !== dir),
      },
      hasChanges: true,
    });
  },

  save: async () => {
    const current = get().settings;
    if (!current) return;
    set({ loading: true, error: null });
    try {
      await saveSettings(current);
      set({ loading: false, hasChanges: false });
    } catch (err) {
      set({ error: String(err), loading: false });
      throw err;
    }
  },

  reset: async () => {
    set({ loading: true, error: null });
    try {
      const settings = await resetSettings();
      set({ settings, loading: false, hasChanges: false });
    } catch (err) {
      set({ error: String(err), loading: false });
      throw err;
    }
  },
}));
