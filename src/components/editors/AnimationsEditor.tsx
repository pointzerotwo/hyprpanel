import { useConfigStore } from "../../stores/configStore";
import { Slider } from "../controls/Slider";
import { Toggle } from "../controls/Toggle";
import { Select } from "../controls/Select";

const curveOptions = [
  { value: "default" as const, label: "Default" },
  { value: "linear" as const, label: "Linear" },
  { value: "ease" as const, label: "Ease" },
  { value: "ease-in" as const, label: "Ease In" },
  { value: "ease-out" as const, label: "Ease Out" },
  { value: "ease-in-out" as const, label: "Ease In-Out" },
];

export function AnimationsEditor() {
  const { hyprlandConfig, updateHyprlandConfig } = useConfigStore();
  const { animations } = hyprlandConfig;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-[var(--color-text-primary)] mb-6">
          Animations
        </h2>
        <p className="text-sm text-[var(--color-text-secondary)] mb-6">
          Configure window and workspace animation settings.
        </p>
      </div>

      <Toggle
        label="Enable Animations"
        checked={animations.enabled}
        onChange={(enabled) => updateHyprlandConfig("animations", { enabled })}
        description="Toggle all window and workspace animations"
      />

      <div className={animations.enabled ? "" : "opacity-50 pointer-events-none"}>
        <div className="space-y-6">
          <Select
            label="Animation Curve"
            value={animations.curve}
            options={curveOptions}
            onChange={(curve) => updateHyprlandConfig("animations", { curve })}
          />

          <Slider
            label="Global Speed"
            value={animations.speed}
            min={1}
            max={10}
            onChange={(speed) => updateHyprlandConfig("animations", { speed })}
          />

          <Slider
            label="Window Animation Speed"
            value={animations.windowsSpeed}
            min={1}
            max={10}
            onChange={(windowsSpeed) => updateHyprlandConfig("animations", { windowsSpeed })}
          />

          <Slider
            label="Fade Speed"
            value={animations.fadeSpeed}
            min={1}
            max={10}
            onChange={(fadeSpeed) => updateHyprlandConfig("animations", { fadeSpeed })}
          />

          <Slider
            label="Workspace Transition Speed"
            value={animations.workspacesSpeed}
            min={1}
            max={10}
            onChange={(workspacesSpeed) => updateHyprlandConfig("animations", { workspacesSpeed })}
          />
        </div>
      </div>

      {/* Animation Preview */}
      <div className="mt-8 p-6 rounded-xl bg-[var(--color-surface)] border border-[var(--color-glass-border)]">
        <h3 className="text-sm font-medium text-[var(--color-text-secondary)] mb-4">
          Preview
        </h3>
        <div className="flex gap-4 items-center justify-center h-24">
          <div
            className={`w-16 h-16 rounded-lg bg-[var(--color-accent)] ${
              animations.enabled ? "animate-bounce" : ""
            }`}
            style={{
              animationDuration: `${1.1 - animations.speed * 0.1}s`,
            }}
          />
          <div className="text-xs text-[var(--color-text-muted)]">
            {animations.enabled ? "Animation enabled" : "Animation disabled"}
          </div>
        </div>
      </div>
    </div>
  );
}
