import { useState, useEffect } from "react";
import { Slider } from "../controls/Slider";
import { ColorPicker } from "../controls/ColorPicker";
import { toast } from "../ui/Toast";
import {
  loadKittyConfig,
  applyKittyConfig,
  toFrontendKittyConfig,
  toBackendKittyConfig,
} from "../../lib/tauri";

interface KittyState {
  fontFamily: string;
  fontSize: number;
  backgroundColor: string;
  foregroundColor: string;
  cursorColor: string;
  selectionBackground: string;
  selectionForeground: string;
  backgroundOpacity: number;
  windowPaddingWidth: number;
}

const defaultConfig: KittyState = {
  fontFamily: "monospace",
  fontSize: 12,
  backgroundColor: "#1f1f28",
  foregroundColor: "#dcd7ba",
  cursorColor: "#c8c093",
  selectionBackground: "#2d4f67",
  selectionForeground: "#c8c093",
  backgroundOpacity: 1.0,
  windowPaddingWidth: 10,
};

export function KittyEditor() {
  const [config, setConfig] = useState<KittyState>(defaultConfig);
  const [hasChanges, setHasChanges] = useState(false);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      const data = await loadKittyConfig();
      setConfig(toFrontendKittyConfig(data));
    } catch (error) {
      console.error("Failed to load kitty config:", error);
    }
  };

  const updateConfig = (updates: Partial<KittyState>) => {
    setConfig((prev) => ({ ...prev, ...updates }));
    setHasChanges(true);
  };

  const handleApply = async () => {
    setApplying(true);
    try {
      await applyKittyConfig(toBackendKittyConfig(config));
      setHasChanges(false);
      toast.success("Kitty config applied!");
    } catch (error) {
      toast.error(`Failed to apply: ${error}`);
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-[var(--color-text-primary)] mb-2">
            Kitty Terminal
          </h2>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Customize your Kitty terminal appearance.
          </p>
        </div>
        <button
          onClick={handleApply}
          disabled={!hasChanges || applying}
          className={`px-6 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${
            hasChanges && !applying
              ? "bg-[var(--color-accent)] text-white hover:bg-[var(--color-accent-hover)]"
              : "bg-[var(--color-surface)] text-[var(--color-text-muted)] cursor-not-allowed"
          }`}
        >
          {applying ? "Applying..." : "Apply"}
        </button>
      </div>

      {/* Font Settings */}
      <div className="space-y-4">
        <h3 className="text-sm font-medium text-[var(--color-text-secondary)] uppercase tracking-wider">
          Font
        </h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm text-[var(--color-text-secondary)] mb-2">
              Font Family
            </label>
            <input
              type="text"
              value={config.fontFamily}
              onChange={(e) => updateConfig({ fontFamily: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-[var(--color-surface)] border border-[var(--color-glass-border)] text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]/50"
              placeholder="monospace"
            />
          </div>
          <Slider
            label="Font Size"
            value={config.fontSize}
            min={8}
            max={24}
            step={0.5}
            onChange={(fontSize) => updateConfig({ fontSize })}
            unit="pt"
          />
        </div>
      </div>

      {/* Colors */}
      <div className="space-y-4">
        <h3 className="text-sm font-medium text-[var(--color-text-secondary)] uppercase tracking-wider">
          Colors
        </h3>
        <div className="grid grid-cols-2 gap-4">
          <ColorPicker
            label="Background"
            value={config.backgroundColor}
            onChange={(backgroundColor) => updateConfig({ backgroundColor })}
          />
          <ColorPicker
            label="Foreground"
            value={config.foregroundColor}
            onChange={(foregroundColor) => updateConfig({ foregroundColor })}
          />
          <ColorPicker
            label="Cursor"
            value={config.cursorColor}
            onChange={(cursorColor) => updateConfig({ cursorColor })}
          />
          <ColorPicker
            label="Selection Background"
            value={config.selectionBackground}
            onChange={(selectionBackground) => updateConfig({ selectionBackground })}
          />
        </div>
      </div>

      {/* Appearance */}
      <div className="space-y-4">
        <h3 className="text-sm font-medium text-[var(--color-text-secondary)] uppercase tracking-wider">
          Appearance
        </h3>
        <Slider
          label="Background Opacity"
          value={config.backgroundOpacity}
          min={0}
          max={1}
          step={0.05}
          onChange={(backgroundOpacity) => updateConfig({ backgroundOpacity })}
        />
        <Slider
          label="Window Padding"
          value={config.windowPaddingWidth}
          min={0}
          max={50}
          onChange={(windowPaddingWidth) => updateConfig({ windowPaddingWidth })}
          unit="px"
        />
      </div>

      {/* Preview */}
      <div className="p-6 rounded-xl bg-[var(--color-surface)] border border-[var(--color-glass-border)]">
        <h3 className="text-sm font-medium text-[var(--color-text-secondary)] mb-4">
          Preview
        </h3>
        <div
          className="rounded-lg overflow-hidden font-mono text-sm"
          style={{
            backgroundColor: config.backgroundColor,
            color: config.foregroundColor,
            opacity: config.backgroundOpacity,
            padding: `${config.windowPaddingWidth}px`,
            fontFamily: config.fontFamily,
            fontSize: `${config.fontSize}px`,
          }}
        >
          <div className="flex items-center gap-2 mb-3 pb-2 border-b border-white/10">
            <div className="w-3 h-3 rounded-full bg-red-500" />
            <div className="w-3 h-3 rounded-full bg-yellow-500" />
            <div className="w-3 h-3 rounded-full bg-green-500" />
            <span className="ml-2 text-xs opacity-60">kitty</span>
          </div>
          <div>
            <span style={{ color: "#7aa2f7" }}>~</span>
            <span style={{ color: "#9ece6a" }}> ❯ </span>
            <span>neofetch</span>
          </div>
          <div className="mt-1 opacity-70">
            <span style={{ color: "#bb9af7" }}>user</span>
            <span>@</span>
            <span style={{ color: "#7dcfff" }}>arch</span>
          </div>
          <div className="mt-1">
            <span style={{ color: "#e0af68" }}>OS:</span> Arch Linux
          </div>
          <div>
            <span style={{ color: "#e0af68" }}>WM:</span> Hyprland
          </div>
          <div>
            <span style={{ color: "#e0af68" }}>Shell:</span> zsh
          </div>
          <div className="mt-2">
            <span style={{ color: "#7aa2f7" }}>~</span>
            <span style={{ color: "#9ece6a" }}> ❯ </span>
            <span
              className="inline-block w-2 h-4 animate-pulse"
              style={{ backgroundColor: config.cursorColor }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
