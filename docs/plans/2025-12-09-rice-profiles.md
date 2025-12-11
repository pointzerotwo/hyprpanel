# Rice Profiles Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add named rice profiles that users can create, save, switch between, and delete - enabling quick switching between complete desktop configurations.

**Architecture:** Profiles store complete snapshots of all config types (Hyprland, Waybar, Mako, Kitty, wallpaper). Stored as JSON files in `~/.config/hyprpanel/profiles/`. A profile switcher dropdown in the header allows quick switching. The Rust backend handles profile CRUD operations and applies configs when switching.

**Tech Stack:** TypeScript (Zustand store), Rust (Tauri commands), JSON (profile storage)

---

## Task Summary

| Task | Component | Files |
|------|-----------|-------|
| 1 | Profile types & store | `src/stores/profileStore.ts`, `src/lib/tauri.ts` |
| 2 | Rust profile backend | `src-tauri/src/profiles.rs`, `src-tauri/src/lib.rs` |
| 3 | Profile switcher UI | `src/components/layout/ProfileSwitcher.tsx` |
| 4 | Save profile dialog | `src/components/profiles/SaveProfileDialog.tsx` |
| 5 | Profile manager page | `src/components/profiles/ProfileManager.tsx` |
| 6 | Wire up to sidebar/header | `src/components/layout/Header.tsx`, `Sidebar.tsx` |

---

## Task 1: Profile Types & Zustand Store

**Files:**
- Create: `src/stores/profileStore.ts`
- Modify: `src/lib/tauri.ts` (add profile type exports)

### Step 1: Add profile types to tauri.ts

Add to `src/lib/tauri.ts` after the Kitty types:

```typescript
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
```

### Step 2: Create profile store

Create `src/stores/profileStore.ts`:

```typescript
import { create } from "zustand";
import type { ProfileMetadata } from "../lib/tauri";
import {
  listProfiles,
  loadProfile,
  saveProfile,
  deleteProfile,
  applyProfile,
  renameProfile,
  getActiveProfileId,
} from "../lib/tauri";

interface ProfileStore {
  profiles: ProfileMetadata[];
  activeProfileId: string | null;
  loading: boolean;
  error: string | null;

  fetchProfiles: () => Promise<void>;
  createProfile: (name: string) => Promise<string>;
  switchProfile: (id: string) => Promise<void>;
  removeProfile: (id: string) => Promise<void>;
  renameProfile: (id: string, newName: string) => Promise<void>;
}

export const useProfileStore = create<ProfileStore>((set, get) => ({
  profiles: [],
  activeProfileId: null,
  loading: false,
  error: null,

  fetchProfiles: async () => {
    set({ loading: true, error: null });
    try {
      const [profiles, activeId] = await Promise.all([
        listProfiles(),
        getActiveProfileId(),
      ]);
      set({ profiles, activeProfileId: activeId, loading: false });
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },

  createProfile: async (name: string) => {
    set({ loading: true, error: null });
    try {
      const id = await saveProfile(name);
      await get().fetchProfiles();
      return id;
    } catch (err) {
      set({ error: String(err), loading: false });
      throw err;
    }
  },

  switchProfile: async (id: string) => {
    set({ loading: true, error: null });
    try {
      await applyProfile(id);
      set({ activeProfileId: id, loading: false });
    } catch (err) {
      set({ error: String(err), loading: false });
      throw err;
    }
  },

  removeProfile: async (id: string) => {
    set({ loading: true, error: null });
    try {
      await deleteProfile(id);
      await get().fetchProfiles();
    } catch (err) {
      set({ error: String(err), loading: false });
      throw err;
    }
  },

  renameProfile: async (id: string, newName: string) => {
    set({ loading: true, error: null });
    try {
      await renameProfile(id, newName);
      await get().fetchProfiles();
    } catch (err) {
      set({ error: String(err), loading: false });
      throw err;
    }
  },
}));
```

### Step 3: Verify TypeScript compiles

Run: `~/.bun/bin/bun run build`
Expected: Build succeeds (Rust commands not implemented yet, but types are valid)

---

## Task 2: Rust Profile Backend

**Files:**
- Create: `src-tauri/src/profiles.rs`
- Modify: `src-tauri/src/lib.rs`
- Modify: `src-tauri/src/config/mod.rs` (add KittyConfig to exports if needed)

### Step 1: Create profiles.rs module

Create `src-tauri/src/profiles.rs`:

```rust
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
```

### Step 2: Add uuid and chrono dependencies to Cargo.toml

Add to `src-tauri/Cargo.toml` under `[dependencies]`:

```toml
uuid = { version = "1.0", features = ["v4"] }
chrono = { version = "0.4", features = ["serde"] }
```

### Step 3: Update lib.rs with profile commands

Add to `src-tauri/src/lib.rs`:

At the top, add module declaration:
```rust
mod profiles;
```

Add the Tauri commands:
```rust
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
```

Register in `invoke_handler`:
```rust
.invoke_handler(tauri::generate_handler![
    // ... existing handlers ...
    // Profiles
    list_profiles,
    load_profile,
    save_profile,
    update_profile,
    delete_profile,
    apply_profile,
    rename_profile,
    get_active_profile_id,
])
```

### Step 4: Verify Rust compiles

Run: `cd /home/zach/Projects/hyprland-ricer/hyprpanel/src-tauri && cargo check`
Expected: Compiles with no errors

---

## Task 3: Profile Switcher Dropdown

**Files:**
- Create: `src/components/layout/ProfileSwitcher.tsx`

### Step 1: Create ProfileSwitcher component

Create `src/components/layout/ProfileSwitcher.tsx`:

```tsx
import { useState, useEffect, useRef } from "react";
import { useProfileStore } from "../../stores/profileStore";

interface ProfileSwitcherProps {
  onSaveNew: () => void;
  onManage: () => void;
}

export function ProfileSwitcher({ onSaveNew, onManage }: ProfileSwitcherProps) {
  const { profiles, activeProfileId, loading, fetchProfiles, switchProfile } = useProfileStore();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchProfiles();
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const activeProfile = profiles.find((p) => p.id === activeProfileId);

  const handleSwitch = async (id: string) => {
    try {
      await switchProfile(id);
      setIsOpen(false);
    } catch (err) {
      console.error("Failed to switch profile:", err);
    }
  };

  return (
    <div ref={dropdownRef} className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={loading}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--color-surface)] border border-[var(--color-glass-border)] text-sm text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)] transition-colors disabled:opacity-50"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
        <span className="max-w-32 truncate">
          {activeProfile?.name || "No Profile"}
        </span>
        <svg
          className={`w-4 h-4 transition-transform ${isOpen ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute top-full right-0 mt-1 w-56 py-1 rounded-xl bg-[var(--color-surface)] border border-[var(--color-glass-border)] shadow-lg z-50 overflow-hidden">
          {profiles.length === 0 ? (
            <div className="px-4 py-3 text-sm text-[var(--color-text-muted)]">
              No profiles yet
            </div>
          ) : (
            <div className="max-h-64 overflow-y-auto">
              {profiles.map((profile) => (
                <button
                  key={profile.id}
                  onClick={() => handleSwitch(profile.id)}
                  className={`w-full px-4 py-2 text-left text-sm transition-colors flex items-center gap-2 ${
                    profile.id === activeProfileId
                      ? "bg-[var(--color-accent)] text-white"
                      : "text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)]"
                  }`}
                >
                  {profile.id === activeProfileId && (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                  <span className={profile.id === activeProfileId ? "" : "ml-6"}>
                    {profile.name}
                  </span>
                </button>
              ))}
            </div>
          )}

          <div className="border-t border-[var(--color-glass-border)] mt-1 pt-1">
            <button
              onClick={() => {
                setIsOpen(false);
                onSaveNew();
              }}
              className="w-full px-4 py-2 text-left text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Save Current as New
            </button>
            <button
              onClick={() => {
                setIsOpen(false);
                onManage();
              }}
              className="w-full px-4 py-2 text-left text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Manage Profiles
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
```

### Step 2: Verify TypeScript compiles

Run: `~/.bun/bin/bun run build`
Expected: Build succeeds

---

## Task 4: Save Profile Dialog

**Files:**
- Create: `src/components/profiles/SaveProfileDialog.tsx`

### Step 1: Create profiles component directory and dialog

Create `src/components/profiles/SaveProfileDialog.tsx`:

```tsx
import { useState } from "react";
import { useProfileStore } from "../../stores/profileStore";

interface SaveProfileDialogProps {
  onClose: () => void;
  onSaved: (id: string) => void;
}

export function SaveProfileDialog({ onClose, onSaved }: SaveProfileDialogProps) {
  const { createProfile } = useProfileStore();
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    if (!name.trim()) {
      setError("Please enter a profile name");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const id = await createProfile(name.trim());
      onSaved(id);
    } catch (err) {
      setError(String(err));
    } finally {
      setSaving(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !saving) {
      handleSave();
    }
    if (e.key === "Escape") {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="glass-card w-full max-w-md overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-[var(--color-glass-border)]">
          <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">
            Save Profile
          </h3>
          <p className="text-sm text-[var(--color-text-muted)] mt-1">
            Save your current configuration as a named profile
          </p>
        </div>

        {/* Content */}
        <div className="p-6">
          <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">
            Profile Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="My Awesome Rice"
            autoFocus
            className="w-full px-4 py-2.5 rounded-xl bg-[var(--color-surface)] border border-[var(--color-glass-border)] text-sm text-[var(--color-text-primary)] placeholder-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]/50"
          />

          {error && (
            <p className="mt-2 text-sm text-red-400">{error}</p>
          )}

          <p className="mt-4 text-xs text-[var(--color-text-muted)]">
            This will save your current Hyprland, Waybar, Mako, Kitty configs and wallpaper.
          </p>
        </div>

        {/* Actions */}
        <div className="p-6 border-t border-[var(--color-glass-border)] flex justify-end gap-3">
          <button
            onClick={onClose}
            disabled={saving}
            className="px-4 py-2 rounded-lg text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !name.trim()}
            className="px-6 py-2 rounded-lg text-sm font-semibold bg-[var(--color-accent)] text-white hover:bg-[var(--color-accent-hover)] transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {saving ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Saving...
              </>
            ) : (
              "Save Profile"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
```

### Step 2: Verify TypeScript compiles

Run: `~/.bun/bin/bun run build`
Expected: Build succeeds

---

## Task 5: Profile Manager Page

**Files:**
- Create: `src/components/profiles/ProfileManager.tsx`

### Step 1: Create ProfileManager component

Create `src/components/profiles/ProfileManager.tsx`:

```tsx
import { useState, useEffect } from "react";
import { useProfileStore } from "../../stores/profileStore";
import { SaveProfileDialog } from "./SaveProfileDialog";

interface ProfileManagerProps {
  onClose: () => void;
}

export function ProfileManager({ onClose }: ProfileManagerProps) {
  const {
    profiles,
    activeProfileId,
    loading,
    fetchProfiles,
    switchProfile,
    removeProfile,
    renameProfile,
  } = useProfileStore();

  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    fetchProfiles();
  }, []);

  const handleStartEdit = (id: string, currentName: string) => {
    setEditingId(id);
    setEditName(currentName);
  };

  const handleSaveEdit = async () => {
    if (!editingId || !editName.trim()) return;
    try {
      await renameProfile(editingId, editName.trim());
      setEditingId(null);
    } catch (err) {
      console.error("Failed to rename:", err);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await removeProfile(id);
      setDeletingId(null);
    } catch (err) {
      console.error("Failed to delete:", err);
    }
  };

  const handleSwitch = async (id: string) => {
    try {
      await switchProfile(id);
    } catch (err) {
      console.error("Failed to switch:", err);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="glass-card w-full max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-[var(--color-glass-border)] flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">
              Manage Profiles
            </h3>
            <p className="text-sm text-[var(--color-text-muted)] mt-1">
              Create, edit, and switch between your rice profiles
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-[var(--color-surface-hover)] transition-colors"
          >
            <svg className="w-5 h-5 text-[var(--color-text-muted)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading && profiles.length === 0 ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-8 h-8 border-2 border-[var(--color-accent)] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : profiles.length === 0 ? (
            <div className="text-center py-12">
              <svg className="w-12 h-12 mx-auto text-[var(--color-text-muted)] mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
              <p className="text-[var(--color-text-secondary)] mb-4">
                No profiles yet. Save your current config as a profile!
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {profiles.map((profile) => (
                <div
                  key={profile.id}
                  className={`p-4 rounded-xl border transition-colors ${
                    profile.id === activeProfileId
                      ? "bg-[var(--color-accent)]/10 border-[var(--color-accent)]/30"
                      : "bg-[var(--color-surface)] border-[var(--color-glass-border)]"
                  }`}
                >
                  {editingId === profile.id ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleSaveEdit();
                          if (e.key === "Escape") setEditingId(null);
                        }}
                        autoFocus
                        className="flex-1 px-3 py-1.5 rounded-lg bg-[var(--color-surface)] border border-[var(--color-glass-border)] text-sm"
                      />
                      <button
                        onClick={handleSaveEdit}
                        className="p-1.5 rounded-lg bg-[var(--color-accent)] text-white"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="p-1.5 rounded-lg hover:bg-[var(--color-surface-hover)]"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ) : deletingId === profile.id ? (
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-[var(--color-text-primary)]">
                        Delete "{profile.name}"?
                      </p>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleDelete(profile.id)}
                          className="px-3 py-1 rounded-lg bg-red-500 text-white text-sm"
                        >
                          Delete
                        </button>
                        <button
                          onClick={() => setDeletingId(null)}
                          className="px-3 py-1 rounded-lg hover:bg-[var(--color-surface-hover)] text-sm"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-[var(--color-text-primary)]">
                            {profile.name}
                          </span>
                          {profile.id === activeProfileId && (
                            <span className="px-2 py-0.5 text-xs rounded-full bg-[var(--color-accent)] text-white">
                              Active
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[var(--color-text-muted)] mt-1">
                          Updated {formatDate(profile.updated_at)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        {profile.id !== activeProfileId && (
                          <button
                            onClick={() => handleSwitch(profile.id)}
                            className="p-2 rounded-lg hover:bg-[var(--color-surface-hover)] text-[var(--color-text-secondary)]"
                            title="Switch to this profile"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                          </button>
                        )}
                        <button
                          onClick={() => handleStartEdit(profile.id, profile.name)}
                          className="p-2 rounded-lg hover:bg-[var(--color-surface-hover)] text-[var(--color-text-secondary)]"
                          title="Rename"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                        <button
                          onClick={() => setDeletingId(profile.id)}
                          className="p-2 rounded-lg hover:bg-red-500/10 text-red-400"
                          title="Delete"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-[var(--color-glass-border)]">
          <button
            onClick={() => setShowSaveDialog(true)}
            className="w-full px-4 py-2.5 rounded-xl bg-[var(--color-accent)] text-white text-sm font-medium hover:bg-[var(--color-accent-hover)] transition-colors flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Save Current Config as New Profile
          </button>
        </div>
      </div>

      {showSaveDialog && (
        <SaveProfileDialog
          onClose={() => setShowSaveDialog(false)}
          onSaved={() => setShowSaveDialog(false)}
        />
      )}
    </div>
  );
}
```

### Step 2: Verify TypeScript compiles

Run: `~/.bun/bin/bun run build`
Expected: Build succeeds

---

## Task 6: Wire Up to Header

**Files:**
- Modify: `src/components/layout/Header.tsx`
- Modify: `src/App.tsx` (if needed for state management)

### Step 1: Update Header component

First read current Header.tsx, then add ProfileSwitcher.

Modify `src/components/layout/Header.tsx`:

```tsx
import { useState } from "react";
import { ProfileSwitcher } from "./ProfileSwitcher";
import { SaveProfileDialog } from "../profiles/SaveProfileDialog";
import { ProfileManager } from "../profiles/ProfileManager";

export function Header() {
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [showManager, setShowManager] = useState(false);

  return (
    <>
      <header className="glass-subtle px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
            </svg>
          </div>
          <h1 className="text-lg font-semibold text-[var(--color-text-primary)]">
            HyprPanel
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <ProfileSwitcher
            onSaveNew={() => setShowSaveDialog(true)}
            onManage={() => setShowManager(true)}
          />
        </div>
      </header>

      {showSaveDialog && (
        <SaveProfileDialog
          onClose={() => setShowSaveDialog(false)}
          onSaved={() => setShowSaveDialog(false)}
        />
      )}

      {showManager && (
        <ProfileManager onClose={() => setShowManager(false)} />
      )}
    </>
  );
}
```

### Step 2: Verify full build

Run: `~/.bun/bin/bun run build`
Expected: Build succeeds with no errors

### Step 3: Test the application

Run: `~/.bun/bin/bun run tauri dev`
Expected:
- Profile switcher appears in header
- Can create new profile
- Can switch between profiles
- Can rename and delete profiles
- Configs apply when switching

---

## Verification Checklist

- [ ] TypeScript compiles with no errors
- [ ] Rust compiles with no errors
- [ ] Can create a new profile from current config
- [ ] Profile list shows in switcher dropdown
- [ ] Switching profiles applies all configs (hyprland, waybar, mako, kitty, wallpaper)
- [ ] Can rename profiles
- [ ] Can delete profiles
- [ ] Active profile indicator shows correctly
- [ ] Profile manager dialog works

---

## File Summary

**Frontend (TypeScript):**
- `src/stores/profileStore.ts` - Zustand store for profile state
- `src/lib/tauri.ts` - Profile types and Tauri command bindings
- `src/components/layout/ProfileSwitcher.tsx` - Dropdown switcher
- `src/components/profiles/SaveProfileDialog.tsx` - Save dialog
- `src/components/profiles/ProfileManager.tsx` - Full manager UI
- `src/components/layout/Header.tsx` - Wire up switcher

**Backend (Rust):**
- `src-tauri/src/profiles.rs` - Profile CRUD operations
- `src-tauri/src/lib.rs` - Tauri command handlers
- `src-tauri/Cargo.toml` - Add uuid, chrono deps
