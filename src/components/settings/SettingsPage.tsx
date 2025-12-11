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
