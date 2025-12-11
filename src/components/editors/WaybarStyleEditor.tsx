import { useConfigStore } from "../../stores/configStore";
import { Slider } from "../controls/Slider";
import { ColorPicker } from "../controls/ColorPicker";

export function WaybarStyleEditor() {
  const { waybarStyle, updateWaybarStyle } = useConfigStore();

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-[var(--color-text-primary)] mb-6">
          Waybar Style
        </h2>
        <p className="text-sm text-[var(--color-text-secondary)] mb-6">
          Configure the appearance of your Waybar panel.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <ColorPicker
          label="Background Color"
          value={waybarStyle.backgroundColor}
          onChange={(backgroundColor) => updateWaybarStyle({ backgroundColor })}
        />

        <ColorPicker
          label="Foreground Color"
          value={waybarStyle.foregroundColor}
          onChange={(foregroundColor) => updateWaybarStyle({ foregroundColor })}
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-[var(--color-text-primary)]">
          Font Family
        </label>
        <input
          type="text"
          value={waybarStyle.fontFamily}
          onChange={(e) => updateWaybarStyle({ fontFamily: e.target.value })}
          className="w-full px-3 py-2 rounded-lg bg-[var(--color-surface)] text-[var(--color-text-primary)] text-sm border border-[var(--color-glass-border)] focus:border-[var(--color-accent)] focus:outline-none transition-colors"
          placeholder="monospace"
        />
      </div>

      <Slider
        label="Font Size"
        value={waybarStyle.fontSize}
        min={8}
        max={24}
        onChange={(fontSize) => updateWaybarStyle({ fontSize })}
        unit="px"
      />

      <Slider
        label="Border Radius"
        value={waybarStyle.borderRadius}
        min={0}
        max={20}
        onChange={(borderRadius) => updateWaybarStyle({ borderRadius })}
        unit="px"
      />

      <Slider
        label="Padding"
        value={waybarStyle.padding}
        min={0}
        max={20}
        onChange={(padding) => updateWaybarStyle({ padding })}
        unit="px"
      />

      <Slider
        label="Margin"
        value={waybarStyle.margin}
        min={0}
        max={20}
        onChange={(margin) => updateWaybarStyle({ margin })}
        unit="px"
      />

      {/* Waybar Preview */}
      <div className="mt-8 p-6 rounded-xl bg-[var(--color-surface)] border border-[var(--color-glass-border)]">
        <h3 className="text-sm font-medium text-[var(--color-text-secondary)] mb-4">
          Preview
        </h3>
        <div
          className="p-2 flex items-center justify-between"
          style={{
            backgroundColor: waybarStyle.backgroundColor,
            color: waybarStyle.foregroundColor,
            fontFamily: waybarStyle.fontFamily,
            fontSize: `${waybarStyle.fontSize}px`,
            borderRadius: `${waybarStyle.borderRadius}px`,
            padding: `${waybarStyle.padding}px`,
            margin: `${waybarStyle.margin}px`,
          }}
        >
          <div className="flex items-center gap-4">
            <span className="opacity-80">1</span>
            <span className="opacity-80">2</span>
            <span>3</span>
            <span className="opacity-50">4</span>
            <span className="opacity-50">5</span>
          </div>
          <div>
            <span>Monday 14:30</span>
          </div>
          <div className="flex items-center gap-4">
            <span>WiFi</span>
            <span>Vol</span>
            <span>85%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
