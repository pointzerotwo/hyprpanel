import { useConfigStore } from "../../stores/configStore";
import { Slider } from "../controls/Slider";
import { Toggle } from "../controls/Toggle";

export function DecorationsEditor() {
  const { hyprlandConfig, updateHyprlandConfig } = useConfigStore();
  const { decorations } = hyprlandConfig;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-[var(--color-text-primary)] mb-6">
          Decorations
        </h2>
        <p className="text-sm text-[var(--color-text-secondary)] mb-6">
          Configure window appearance including rounding, opacity, and shadows.
        </p>
      </div>

      <Slider
        label="Corner Rounding"
        value={decorations.rounding}
        min={0}
        max={30}
        onChange={(rounding) => updateHyprlandConfig("decorations", { rounding })}
        unit="px"
      />

      <Slider
        label="Window Opacity"
        value={decorations.opacity}
        min={0}
        max={1}
        step={0.05}
        onChange={(opacity) => updateHyprlandConfig("decorations", { opacity })}
      />

      <Toggle
        label="Window Shadows"
        checked={decorations.shadow}
        onChange={(shadow) => updateHyprlandConfig("decorations", { shadow })}
        description="Enable drop shadows on windows"
      />

      <div className={decorations.shadow ? "" : "opacity-50 pointer-events-none"}>
        <Slider
          label="Shadow Range"
          value={decorations.shadowRange}
          min={1}
          max={20}
          onChange={(shadowRange) => updateHyprlandConfig("decorations", { shadowRange })}
          unit="px"
        />

        <div className="mt-6 grid grid-cols-2 gap-4">
          <Slider
            label="Shadow Offset X"
            value={decorations.shadowOffset[0]}
            min={-10}
            max={10}
            onChange={(x) =>
              updateHyprlandConfig("decorations", {
                shadowOffset: [x, decorations.shadowOffset[1]],
              })
            }
            unit="px"
          />
          <Slider
            label="Shadow Offset Y"
            value={decorations.shadowOffset[1]}
            min={-10}
            max={10}
            onChange={(y) =>
              updateHyprlandConfig("decorations", {
                shadowOffset: [decorations.shadowOffset[0], y],
              })
            }
            unit="px"
          />
        </div>
      </div>

      {/* Decoration Preview */}
      <div className="mt-8 p-6 rounded-xl bg-[var(--color-surface)] border border-[var(--color-glass-border)]">
        <h3 className="text-sm font-medium text-[var(--color-text-secondary)] mb-4">
          Preview
        </h3>
        <div className="flex justify-center py-8">
          <div
            className="w-32 h-24 bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white text-xs font-medium"
            style={{
              borderRadius: `${decorations.rounding}px`,
              opacity: decorations.opacity,
              boxShadow: decorations.shadow
                ? `${decorations.shadowOffset[0]}px ${decorations.shadowOffset[1]}px ${decorations.shadowRange}px rgba(0,0,0,0.5)`
                : "none",
            }}
          >
            Window
          </div>
        </div>
      </div>
    </div>
  );
}
