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
