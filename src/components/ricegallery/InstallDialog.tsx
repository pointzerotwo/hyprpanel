import { useState } from "react";
import type { GitHubRepo, DetectedConfig } from "../../lib/github";
import { getRawFileContent } from "../../lib/github";
import { createBackup } from "../../lib/tauri";

interface InstallDialogProps {
  repo: GitHubRepo;
  configs: DetectedConfig[];
  onClose: () => void;
}

export function InstallDialog({ repo, configs, onClose }: InstallDialogProps) {
  const [selectedConfigs, setSelectedConfigs] = useState<Set<string>>(
    new Set(configs.map((c) => c.type))
  );
  const [backupEnabled, setBackupEnabled] = useState(true);
  const [installing, setInstalling] = useState(false);
  const [status, setStatus] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  const toggleConfig = (type: string) => {
    const newSelected = new Set(selectedConfigs);
    if (newSelected.has(type)) {
      newSelected.delete(type);
    } else {
      newSelected.add(type);
    }
    setSelectedConfigs(newSelected);
  };

  const handleInstall = async () => {
    if (selectedConfigs.size === 0) return;

    setInstalling(true);
    setError(null);

    try {
      // Create backup first if enabled
      if (backupEnabled) {
        setStatus("Creating backup...");
        await createBackup();
      }

      // Download and install each selected config
      for (const config of configs) {
        if (!selectedConfigs.has(config.type)) continue;

        setStatus(`Installing ${config.type}...`);

        // Download all files for this config
        for (const file of config.files) {
          const content = await getRawFileContent(
            repo.owner.login,
            repo.name,
            repo.default_branch,
            `${config.path}/${file}`
          );

          // TODO: Send to Rust backend to write to appropriate location
          // For now, just log what we would install
          console.log(`Would install ${config.path}/${file}:`, content.slice(0, 100));
        }
      }

      setStatus("Installation complete!");
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Installation failed");
      setStatus("");
    } finally {
      setInstalling(false);
    }
  };

  const configTypeLabels: Record<string, string> = {
    hyprland: "Hyprland",
    waybar: "Waybar",
    mako: "Mako (Notifications)",
    kitty: "Kitty Terminal",
  };

  const configTypeDescriptions: Record<string, string> = {
    hyprland: "Window manager appearance settings",
    waybar: "Status bar styling and layout",
    mako: "Notification daemon appearance",
    kitty: "Terminal colors and fonts",
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="glass-card w-full max-w-lg overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-[var(--color-glass-border)]">
          <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">
            Install from {repo.name}
          </h3>
          <p className="text-sm text-[var(--color-text-muted)] mt-1">
            Select which configurations to install
          </p>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Config Selection */}
          <div className="space-y-3 mb-6">
            {configs.map((config) => (
              <label
                key={config.type}
                className={`flex items-start gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                  selectedConfigs.has(config.type)
                    ? "bg-[var(--color-accent)]/10 border border-[var(--color-accent)]/30"
                    : "bg-[var(--color-surface)] border border-transparent hover:bg-[var(--color-surface-hover)]"
                }`}
              >
                <input
                  type="checkbox"
                  checked={selectedConfigs.has(config.type)}
                  onChange={() => toggleConfig(config.type)}
                  className="mt-1 w-4 h-4 rounded border-[var(--color-glass-border)] text-[var(--color-accent)] focus:ring-[var(--color-accent)]"
                />
                <div className="flex-1">
                  <div className="font-medium text-[var(--color-text-primary)]">
                    {configTypeLabels[config.type]}
                  </div>
                  <div className="text-xs text-[var(--color-text-muted)] mt-0.5">
                    {configTypeDescriptions[config.type]}
                  </div>
                  <div className="text-xs text-[var(--color-text-muted)] mt-1">
                    {config.files.length} file{config.files.length !== 1 ? "s" : ""}: {config.files.join(", ")}
                  </div>
                </div>
              </label>
            ))}
          </div>

          {/* Backup Toggle */}
          <label className="flex items-center gap-3 p-3 rounded-lg bg-[var(--color-surface)] cursor-pointer">
            <input
              type="checkbox"
              checked={backupEnabled}
              onChange={(e) => setBackupEnabled(e.target.checked)}
              className="w-4 h-4 rounded border-[var(--color-glass-border)] text-[var(--color-accent)] focus:ring-[var(--color-accent)]"
            />
            <div>
              <div className="font-medium text-[var(--color-text-primary)]">
                Backup current configs
              </div>
              <div className="text-xs text-[var(--color-text-muted)]">
                Save your current settings before installing
              </div>
            </div>
          </label>

          {/* Status */}
          {status && (
            <div className="mt-4 p-3 rounded-lg bg-[var(--color-accent)]/10 text-[var(--color-accent)] text-sm">
              {status}
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="mt-4 p-3 rounded-lg bg-red-500/10 text-red-400 text-sm">
              {error}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="p-6 border-t border-[var(--color-glass-border)] flex justify-end gap-3">
          <button
            onClick={onClose}
            disabled={installing}
            className="px-4 py-2 rounded-lg text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleInstall}
            disabled={installing || selectedConfigs.size === 0}
            className="px-6 py-2 rounded-lg text-sm font-semibold bg-[var(--color-accent)] text-white hover:bg-[var(--color-accent-hover)] transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {installing ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Installing...
              </>
            ) : (
              <>
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                  />
                </svg>
                Install Selected ({selectedConfigs.size})
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
