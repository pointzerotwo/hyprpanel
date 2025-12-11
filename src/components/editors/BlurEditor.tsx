import { useConfigStore } from "../../stores/configStore";
import { Slider } from "../controls/Slider";
import { Toggle } from "../controls/Toggle";

export function BlurEditor() {
  const { hyprlandConfig, updateHyprlandConfig } = useConfigStore();
  const { blur } = hyprlandConfig;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-[var(--color-text-primary)] mb-6">
          Blur Effects
        </h2>
        <p className="text-sm text-[var(--color-text-secondary)] mb-6">
          Configure window blur intensity and visual effects.
        </p>
      </div>

      <Toggle
        label="Enable Blur"
        checked={blur.enabled}
        onChange={(enabled) => updateHyprlandConfig("blur", { enabled })}
        description="Apply blur effect to transparent windows"
      />

      <div className={blur.enabled ? "" : "opacity-50 pointer-events-none"}>
        <div className="space-y-6">
          <Slider
            label="Blur Size"
            value={blur.size}
            min={1}
            max={20}
            onChange={(size) => updateHyprlandConfig("blur", { size })}
          />

          <Slider
            label="Blur Passes"
            value={blur.passes}
            min={1}
            max={10}
            onChange={(passes) => updateHyprlandConfig("blur", { passes })}
          />

          <Slider
            label="Noise"
            value={blur.noise}
            min={0}
            max={0.1}
            step={0.001}
            onChange={(noise) => updateHyprlandConfig("blur", { noise })}
          />

          <Slider
            label="Contrast"
            value={blur.contrast}
            min={0.5}
            max={1.5}
            step={0.01}
            onChange={(contrast) => updateHyprlandConfig("blur", { contrast })}
          />

          <Slider
            label="Brightness"
            value={blur.brightness}
            min={0.5}
            max={1.5}
            step={0.01}
            onChange={(brightness) => updateHyprlandConfig("blur", { brightness })}
          />
        </div>
      </div>

      {/* Blur Preview */}
      <div className="mt-8 p-6 rounded-xl bg-[var(--color-surface)] border border-[var(--color-glass-border)]">
        <h3 className="text-sm font-medium text-[var(--color-text-secondary)] mb-4">
          Preview
        </h3>
        <div className="relative h-32 rounded-lg overflow-hidden">
          {/* Background pattern */}
          <div className="absolute inset-0 bg-gradient-to-br from-purple-600 via-pink-500 to-orange-400" />
          <div className="absolute inset-0 grid grid-cols-4 gap-1">
            {Array.from({ length: 16 }).map((_, i) => (
              <div
                key={i}
                className={`${i % 2 === 0 ? "bg-white/10" : "bg-black/10"}`}
              />
            ))}
          </div>

          {/* Blurred window overlay */}
          <div
            className="absolute inset-4 rounded-lg bg-white/20 flex items-center justify-center text-white text-sm font-medium"
            style={{
              backdropFilter: blur.enabled
                ? `blur(${blur.size}px) contrast(${blur.contrast}) brightness(${blur.brightness})`
                : "none",
              WebkitBackdropFilter: blur.enabled
                ? `blur(${blur.size}px) contrast(${blur.contrast}) brightness(${blur.brightness})`
                : "none",
            }}
          >
            {blur.enabled ? "Blur Enabled" : "Blur Disabled"}
          </div>
        </div>
      </div>
    </div>
  );
}
