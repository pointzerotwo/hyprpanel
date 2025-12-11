import { useState } from "react";
import { useConfigStore } from "../../stores/configStore";
import { ProfileSwitcher } from "./ProfileSwitcher";
import { SaveProfileDialog } from "../profiles/SaveProfileDialog";
import { ProfileManager } from "../profiles/ProfileManager";

export function Header() {
  const { hasUnsavedChanges, activeApp, showMarketplace } = useConfigStore();
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [showManager, setShowManager] = useState(false);

  const appNames: Record<string, string> = {
    hyprland: "Hyprland",
    waybar: "Waybar",
    mako: "Notifications",
    terminal: "Terminal",
  };

  return (
    <>
      <header className="h-14 glass flex items-center justify-between px-6 border-b border-[var(--color-glass-border)]">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-bold bg-gradient-to-r from-purple-400 via-pink-400 to-orange-400 bg-clip-text text-transparent">
            HyprPanel
          </h1>
          <div className="h-6 w-px bg-[var(--color-glass-border)]" />
          <span className="text-sm text-[var(--color-text-secondary)]">
            {showMarketplace ? "Marketplace" : appNames[activeApp]}
          </span>
        </div>

        <div className="flex items-center gap-4">
          {hasUnsavedChanges && (
            <span className="text-xs text-amber-400 flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-400/10">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
              Unsaved changes
            </span>
          )}

          <ProfileSwitcher
            onSaveNew={() => setShowSaveDialog(true)}
            onManage={() => setShowManager(true)}
          />

          <a
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors"
            title="View on GitHub"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
            </svg>
          </a>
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
