import { useState } from "react";
import { save, open } from "@tauri-apps/plugin-dialog";
import { useConfigStore } from "../../stores/configStore";
import { toast } from "../ui/Toast";
import {
  applyConfig,
  applyWaybarStyle,
  applyMakoConfig,
  exportFullRice,
  importFullRice,
  listBackups,
  restoreBackup,
  toBackendHyprlandConfig,
  toBackendWaybarStyle,
  toBackendMakoConfig,
  toFrontendHyprlandConfig,
  toFrontendWaybarStyle,
  toFrontendMakoConfig,
} from "../../lib/tauri";

export function ActionBar() {
  const {
    activeApp,
    hyprlandConfig,
    waybarStyle,
    makoConfig,
    hasUnsavedChanges,
    setHyprlandConfig,
    setWaybarStyle,
    setMakoConfig,
    markSaved,
  } = useConfigStore();

  const [isApplying, setIsApplying] = useState(false);
  const [showRollback, setShowRollback] = useState(false);
  const [backups, setBackups] = useState<string[]>([]);

  const handleApply = async () => {
    setIsApplying(true);

    try {
      // Apply based on active app
      switch (activeApp) {
        case "hyprland":
          await applyConfig(toBackendHyprlandConfig(hyprlandConfig));
          break;
        case "waybar":
          await applyWaybarStyle(toBackendWaybarStyle(waybarStyle));
          break;
        case "mako":
          await applyMakoConfig(toBackendMakoConfig(makoConfig));
          break;
      }

      markSaved();
      toast.success(`${appLabels[activeApp]} config applied!`);
    } catch (error) {
      toast.error(`Failed to apply: ${error}`);
      console.error("Failed to apply config:", error);
    } finally {
      setIsApplying(false);
    }
  };

  const handleApplyAll = async () => {
    setIsApplying(true);

    try {
      await applyConfig(toBackendHyprlandConfig(hyprlandConfig));
      await applyWaybarStyle(toBackendWaybarStyle(waybarStyle));
      await applyMakoConfig(toBackendMakoConfig(makoConfig));

      markSaved();
      toast.success("All configs applied!");
    } catch (error) {
      toast.error(`Failed to apply: ${error}`);
      console.error("Failed to apply all configs:", error);
    } finally {
      setIsApplying(false);
    }
  };

  const handleExport = async () => {
    try {
      const path = await save({
        defaultPath: "hyprpanel-rice.json",
        filters: [{ name: "HyprPanel Rice", extensions: ["json"] }],
      });

      if (path) {
        await exportFullRice(path);
        toast.success("Rice exported successfully!");
      }
    } catch (error) {
      toast.error(`Export failed: ${error}`);
      console.error("Failed to export:", error);
    }
  };

  const handleImport = async () => {
    try {
      const path = await open({
        filters: [{ name: "HyprPanel Rice", extensions: ["json"] }],
        multiple: false,
      });

      if (path && typeof path === "string") {
        const data = await importFullRice(path);
        setHyprlandConfig(toFrontendHyprlandConfig(data.hyprland));
        setWaybarStyle(toFrontendWaybarStyle(data.waybar_style));
        setMakoConfig(toFrontendMakoConfig(data.mako));
        toast.success("Rice imported successfully!");
      }
    } catch (error) {
      toast.error(`Import failed: ${error}`);
      console.error("Failed to import:", error);
    }
  };

  const handleRollbackClick = async () => {
    try {
      const backupList = await listBackups();
      setBackups(backupList);
      setShowRollback(true);
    } catch (error) {
      toast.error(`Failed to list backups: ${error}`);
    }
  };

  const handleRestoreBackup = async (timestamp: string) => {
    try {
      await restoreBackup(timestamp);
      setShowRollback(false);
      toast.success("Backup restored! Changes applied.");
    } catch (error) {
      toast.error(`Restore failed: ${error}`);
    }
  };

  const appLabels: Record<string, string> = {
    hyprland: "Hyprland",
    waybar: "Waybar",
    mako: "Notifications",
  };

  return (
    <>
      <footer className="h-14 glass flex items-center justify-between px-6 border-t border-[var(--color-glass-border)]">
        <div className="flex items-center gap-2">
          <button
            onClick={handleImport}
            className="px-4 py-2 rounded-lg text-sm font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)] transition-all duration-200 active:scale-95"
          >
            Import
          </button>
          <button
            onClick={handleExport}
            className="px-4 py-2 rounded-lg text-sm font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)] transition-all duration-200 active:scale-95"
          >
            Export
          </button>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleRollbackClick}
            className="px-4 py-2 rounded-lg text-sm font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)] transition-all duration-200"
          >
            Rollback
          </button>
          <button
            onClick={handleApplyAll}
            disabled={!hasUnsavedChanges || isApplying}
            className="px-4 py-2 rounded-lg text-sm font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Apply All
          </button>
          <button
            onClick={handleApply}
            disabled={!hasUnsavedChanges || isApplying}
            className={`px-6 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${
              hasUnsavedChanges && !isApplying
                ? "bg-[var(--color-accent)] text-white shadow-lg hover:bg-[var(--color-accent-hover)] glow"
                : "bg-[var(--color-surface)] text-[var(--color-text-muted)] cursor-not-allowed"
            }`}
          >
            {isApplying ? "Applying..." : `Apply ${appLabels[activeApp]}`}
          </button>
        </div>
      </footer>

      {/* Rollback Modal */}
      {showRollback && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="glass-card w-96 max-h-96 overflow-hidden">
            <div className="p-4 border-b border-[var(--color-glass-border)]">
              <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">
                Restore Backup
              </h3>
            </div>
            <div className="p-4 max-h-64 overflow-auto">
              {backups.length === 0 ? (
                <p className="text-sm text-[var(--color-text-muted)] text-center py-4">
                  No backups available
                </p>
              ) : (
                <div className="space-y-2">
                  {backups.map((backup) => (
                    <button
                      key={backup}
                      onClick={() => handleRestoreBackup(backup)}
                      className="w-full px-4 py-3 rounded-lg text-left text-sm bg-[var(--color-surface)] hover:bg-[var(--color-surface-hover)] transition-all duration-200"
                    >
                      <span className="text-[var(--color-text-primary)]">
                        {backup}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="p-4 border-t border-[var(--color-glass-border)]">
              <button
                onClick={() => setShowRollback(false)}
                className="w-full px-4 py-2 rounded-lg text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] transition-all duration-200"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
