# Settings Page Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a Settings page to configure app behavior and custom config file paths.

**Architecture:** Settings stored as JSON in `~/.config/hyprpanel/settings.json`. A new Zustand store manages settings state and syncs with the Rust backend. The Settings page is accessible from the sidebar and displays grouped setting controls.

**Tech Stack:** TypeScript (Zustand store), Rust (Tauri commands), JSON (settings persistence)

---

## Task Summary

| Task | Component | Files |
|------|-----------|-------|
| 1 | Settings types & Rust backend | `src-tauri/src/settings.rs`, `src-tauri/src/lib.rs` |
| 2 | Settings store (frontend) | `src/stores/settingsStore.ts`, `src/lib/tauri.ts` |
| 3 | Settings page UI | `src/components/settings/SettingsPage.tsx` |
| 4 | Wire up to sidebar & editor | `Sidebar.tsx`, `EditorPane.tsx`, `configStore.ts` |

---

## Task 1: Settings Types & Rust Backend

**Files:**
- Create: `src-tauri/src/settings.rs`
- Modify: `src-tauri/src/lib.rs`

### Step 1: Create settings.rs module

Create `src-tauri/src/settings.rs`:

```rust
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
```

### Step 2: Add module and commands to lib.rs

Modify `src-tauri/src/lib.rs`:

Add module declaration at the top with other mods:
```rust
mod settings;
```

Add the Tauri commands after the existing commands:
```rust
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
```

Add to `invoke_handler` in the `run()` function:
```rust
load_settings,
save_settings,
reset_settings,
```

### Step 3: Verify Rust compiles

Run: `cd /home/zach/Projects/hyprland-ricer/hyprpanel/src-tauri && cargo check`
Expected: Compiles with no errors

---

## Task 2: Settings Store (Frontend)

**Files:**
- Modify: `src/lib/tauri.ts`
- Create: `src/stores/settingsStore.ts`

### Step 1: Add settings types to tauri.ts

Add to `src/lib/tauri.ts` after the Profile Commands section:

```typescript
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
```

### Step 2: Create settingsStore.ts

Create `src/stores/settingsStore.ts`:

```typescript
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
```

### Step 3: Verify TypeScript compiles

Run: `~/.bun/bin/bun run build`
Expected: Build succeeds

---

## Task 3: Settings Page UI

**Files:**
- Create: `src/components/settings/SettingsPage.tsx`

### Step 1: Create SettingsPage component

Create `src/components/settings/SettingsPage.tsx`:

```tsx
import { useEffect, useState } from "react";
import { useSettingsStore } from "../../stores/settingsStore";

export function SettingsPage() {
  const {
    settings,
    loading,
    error,
    hasChanges,
    fetchSettings,
    updateConfigPaths,
    updateAutoApply,
    updateCreateBackups,
    addWallpaperDir,
    removeWallpaperDir,
    save,
    reset,
  } = useSettingsStore();

  const [newWallpaperDir, setNewWallpaperDir] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setSaveSuccess(false);
    try {
      await save();
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2000);
    } catch (err) {
      console.error("Failed to save settings:", err);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (confirm("Reset all settings to defaults?")) {
      await reset();
    }
  };

  const handleAddWallpaperDir = () => {
    if (newWallpaperDir.trim()) {
      addWallpaperDir(newWallpaperDir.trim());
      setNewWallpaperDir("");
    }
  };

  if (loading && !settings) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="w-8 h-8 border-2 border-[var(--color-accent)] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!settings) {
    return (
      <div className="text-center py-12 text-[var(--color-text-muted)]">
        Failed to load settings
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-[var(--color-text-primary)]">
            Settings
          </h2>
          <p className="text-sm text-[var(--color-text-muted)] mt-1">
            Configure HyprPanel behavior and file paths
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleReset}
            className="px-4 py-2 rounded-lg text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] transition-colors"
          >
            Reset to Defaults
          </button>
          <button
            onClick={handleSave}
            disabled={!hasChanges || saving}
            className="px-4 py-2 rounded-lg text-sm font-semibold bg-[var(--color-accent)] text-white hover:bg-[var(--color-accent-hover)] transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {saving ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Saving...
              </>
            ) : saveSuccess ? (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Saved
              </>
            ) : (
              "Save Settings"
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* App Behavior */}
      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-[var(--color-text-primary)] uppercase tracking-wider">
          App Behavior
        </h3>
        <div className="space-y-3">
          <label className="flex items-center justify-between p-4 rounded-xl bg-[var(--color-surface)] cursor-pointer">
            <div>
              <div className="font-medium text-[var(--color-text-primary)]">
                Auto-apply changes
              </div>
              <div className="text-xs text-[var(--color-text-muted)] mt-0.5">
                Automatically apply config changes when you modify settings
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.auto_apply}
              onChange={(e) => updateAutoApply(e.target.checked)}
              className="w-5 h-5 rounded border-[var(--color-glass-border)] text-[var(--color-accent)] focus:ring-[var(--color-accent)]"
            />
          </label>
          <label className="flex items-center justify-between p-4 rounded-xl bg-[var(--color-surface)] cursor-pointer">
            <div>
              <div className="font-medium text-[var(--color-text-primary)]">
                Create backups before changes
              </div>
              <div className="text-xs text-[var(--color-text-muted)] mt-0.5">
                Backup current configs before applying new ones
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.create_backups}
              onChange={(e) => updateCreateBackups(e.target.checked)}
              className="w-5 h-5 rounded border-[var(--color-glass-border)] text-[var(--color-accent)] focus:ring-[var(--color-accent)]"
            />
          </label>
        </div>
      </section>

      {/* Config Paths */}
      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-[var(--color-text-primary)] uppercase tracking-wider">
          Config File Paths
        </h3>
        <div className="space-y-3">
          <div className="p-4 rounded-xl bg-[var(--color-surface)]">
            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">
              Hyprland Look & Feel
            </label>
            <input
              type="text"
              value={settings.config_paths.hyprland_looknfeel}
              onChange={(e) => updateConfigPaths({ hyprland_looknfeel: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[var(--color-surface-hover)] border border-[var(--color-glass-border)] text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]/50"
            />
          </div>
          <div className="p-4 rounded-xl bg-[var(--color-surface)]">
            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">
              Waybar Style
            </label>
            <input
              type="text"
              value={settings.config_paths.waybar_style}
              onChange={(e) => updateConfigPaths({ waybar_style: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[var(--color-surface-hover)] border border-[var(--color-glass-border)] text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]/50"
            />
          </div>
          <div className="p-4 rounded-xl bg-[var(--color-surface)]">
            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">
              Waybar Config
            </label>
            <input
              type="text"
              value={settings.config_paths.waybar_config}
              onChange={(e) => updateConfigPaths({ waybar_config: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[var(--color-surface-hover)] border border-[var(--color-glass-border)] text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]/50"
            />
          </div>
          <div className="p-4 rounded-xl bg-[var(--color-surface)]">
            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">
              Mako Config
            </label>
            <input
              type="text"
              value={settings.config_paths.mako_config}
              onChange={(e) => updateConfigPaths({ mako_config: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[var(--color-surface-hover)] border border-[var(--color-glass-border)] text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]/50"
            />
          </div>
          <div className="p-4 rounded-xl bg-[var(--color-surface)]">
            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">
              Kitty Config
            </label>
            <input
              type="text"
              value={settings.config_paths.kitty_config}
              onChange={(e) => updateConfigPaths({ kitty_config: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-[var(--color-surface-hover)] border border-[var(--color-glass-border)] text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]/50"
            />
          </div>
        </div>
      </section>

      {/* Wallpaper Directories */}
      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-[var(--color-text-primary)] uppercase tracking-wider">
          Wallpaper Directories
        </h3>
        <div className="p-4 rounded-xl bg-[var(--color-surface)]">
          <div className="flex gap-2 mb-4">
            <input
              type="text"
              value={newWallpaperDir}
              onChange={(e) => setNewWallpaperDir(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAddWallpaperDir()}
              placeholder="/path/to/wallpapers"
              className="flex-1 px-3 py-2 rounded-lg bg-[var(--color-surface-hover)] border border-[var(--color-glass-border)] text-sm text-[var(--color-text-primary)] placeholder-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]/50"
            />
            <button
              onClick={handleAddWallpaperDir}
              className="px-4 py-2 rounded-lg bg-[var(--color-accent)] text-white text-sm font-medium hover:bg-[var(--color-accent-hover)] transition-colors"
            >
              Add
            </button>
          </div>
          {settings.wallpaper_directories.length === 0 ? (
            <p className="text-sm text-[var(--color-text-muted)]">
              No custom directories. Using system defaults.
            </p>
          ) : (
            <div className="space-y-2">
              {settings.wallpaper_directories.map((dir) => (
                <div
                  key={dir}
                  className="flex items-center justify-between p-2 rounded-lg bg-[var(--color-surface-hover)]"
                >
                  <span className="text-sm text-[var(--color-text-primary)] font-mono">
                    {dir}
                  </span>
                  <button
                    onClick={() => removeWallpaperDir(dir)}
                    className="p-1 rounded hover:bg-red-500/10 text-red-400"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
```

### Step 2: Verify TypeScript compiles

Run: `~/.bun/bin/bun run build`
Expected: Build succeeds

---

## Task 4: Wire Up to Sidebar & EditorPane

**Files:**
- Modify: `src/stores/configStore.ts`
- Modify: `src/components/layout/Sidebar.tsx`
- Modify: `src/components/layout/EditorPane.tsx`

### Step 1: Add showSettings state to configStore

Modify `src/stores/configStore.ts`:

Add to the interface after `showMarketplace: boolean;`:
```typescript
showSettings: boolean;
```

Add to the interface after `setShowMarketplace: (show: boolean) => void;`:
```typescript
setShowSettings: (show: boolean) => void;
```

Add to the store initial state after `showMarketplace: false,`:
```typescript
showSettings: false,
```

Add to the store actions after `setShowMarketplace`:
```typescript
setShowSettings: (show) => set({ showSettings: show, showMarketplace: false }),
```

Update `setShowMarketplace` to clear settings:
```typescript
setShowMarketplace: (show) => set({ showMarketplace: show, showSettings: false }),
```

Update `setActiveApp` to clear both:
```typescript
setActiveApp: (app) => {
  const defaultSection: Record<AppType, ConfigSection> = {
    hyprland: "animations",
    waybar: "style",
    mako: "appearance",
    terminal: "kitty",
  };
  set({ activeApp: app, activeSection: defaultSection[app], showMarketplace: false, showSettings: false });
},
```

Update `setActiveSection` to clear both:
```typescript
setActiveSection: (section) => set({ activeSection: section, showMarketplace: false, showSettings: false }),
```

### Step 2: Add Settings button to Sidebar

Modify `src/components/layout/Sidebar.tsx`:

Update the useConfigStore import to include `showSettings` and `setShowSettings`:
```typescript
const { activeApp, activeSection, showMarketplace, showSettings, setActiveApp, setActiveSection, setShowMarketplace, setShowSettings } = useConfigStore();
```

Add a Settings button after the Rice Gallery button (before the version footer):
```tsx
{/* Settings Button */}
<button
  onClick={() => setShowSettings(true)}
  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
    showSettings
      ? "bg-[var(--color-surface-hover)] text-[var(--color-text-primary)]"
      : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)]"
  }`}
>
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
  Settings
</button>
```

### Step 3: Add Settings page to EditorPane

Modify `src/components/layout/EditorPane.tsx`:

Add import at the top:
```typescript
import { SettingsPage } from "../settings/SettingsPage";
```

Update useConfigStore to include showSettings:
```typescript
const { activeApp, activeSection, showMarketplace, showSettings } = useConfigStore();
```

Update renderEditor to handle Settings before Rice Gallery:
```typescript
const renderEditor = () => {
  // Show Settings if active
  if (showSettings) {
    return <SettingsPage />;
  }

  // Show Rice Gallery if active
  if (showMarketplace) {
    return <RiceGallery />;
  }

  // ... rest of existing code
};
```

### Step 4: Verify full build

Run: `~/.bun/bin/bun run build`
Expected: Build succeeds with no errors

### Step 5: Test the application

Run: `~/.bun/bin/bun run tauri dev`
Expected:
- Settings button appears in sidebar
- Clicking Settings shows the Settings page
- Can modify and save settings
- Settings persist after app restart

---

## Verification Checklist

- [ ] Rust compiles with no errors
- [ ] TypeScript compiles with no errors
- [ ] Settings button appears in sidebar
- [ ] Settings page displays correctly
- [ ] Can toggle auto-apply and create-backups
- [ ] Can modify config file paths
- [ ] Can add/remove wallpaper directories
- [ ] Save button works and shows success
- [ ] Reset to defaults works
- [ ] Settings persist after app restart

---

## File Summary

**Frontend (TypeScript):**
- `src/stores/settingsStore.ts` - Zustand store for settings state
- `src/lib/tauri.ts` - Settings types and Tauri command bindings
- `src/components/settings/SettingsPage.tsx` - Settings UI
- `src/stores/configStore.ts` - Add showSettings state
- `src/components/layout/Sidebar.tsx` - Add Settings button
- `src/components/layout/EditorPane.tsx` - Render Settings page

**Backend (Rust):**
- `src-tauri/src/settings.rs` - Settings CRUD operations
- `src-tauri/src/lib.rs` - Tauri command handlers
