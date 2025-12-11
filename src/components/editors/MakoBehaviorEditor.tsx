import { useConfigStore } from "../../stores/configStore";
import { Slider } from "../controls/Slider";
import { Select } from "../controls/Select";

const anchorOptions = [
  { value: "top-right", label: "Top Right" },
  { value: "top-left", label: "Top Left" },
  { value: "top-center", label: "Top Center" },
  { value: "bottom-right", label: "Bottom Right" },
  { value: "bottom-left", label: "Bottom Left" },
  { value: "bottom-center", label: "Bottom Center" },
];

export function MakoBehaviorEditor() {
  const { makoConfig, updateMakoConfig } = useConfigStore();

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-[var(--color-text-primary)] mb-6">
          Notification Behavior
        </h2>
        <p className="text-sm text-[var(--color-text-secondary)] mb-6">
          Configure how notifications behave on your desktop.
        </p>
      </div>

      <Select
        label="Position"
        value={makoConfig.anchor}
        options={anchorOptions}
        onChange={(anchor) => updateMakoConfig({ anchor })}
      />

      <Slider
        label="Default Timeout"
        value={makoConfig.defaultTimeout}
        min={1000}
        max={30000}
        step={500}
        onChange={(defaultTimeout) => updateMakoConfig({ defaultTimeout })}
        unit="ms"
      />

      <Slider
        label="Max Height"
        value={makoConfig.height}
        min={50}
        max={300}
        step={10}
        onChange={(height) => updateMakoConfig({ height })}
        unit="px"
      />

      {/* Position Preview */}
      <div className="mt-8 p-6 rounded-xl bg-[var(--color-surface)] border border-[var(--color-glass-border)]">
        <h3 className="text-sm font-medium text-[var(--color-text-secondary)] mb-4">
          Position Preview
        </h3>
        <div className="relative h-40 bg-slate-800 rounded-lg overflow-hidden">
          {/* Screen mockup */}
          <div className="absolute inset-2 border border-dashed border-slate-600 rounded">
            {/* Notification position indicator */}
            <div
              className="absolute w-16 h-8 bg-purple-500/80 rounded text-white text-xs flex items-center justify-center"
              style={{
                top: makoConfig.anchor.includes("top") ? "8px" : undefined,
                bottom: makoConfig.anchor.includes("bottom") ? "8px" : undefined,
                left: makoConfig.anchor.includes("left") ? "8px" : undefined,
                right: makoConfig.anchor.includes("right") ? "8px" : undefined,
                ...(makoConfig.anchor.includes("center") && {
                  left: "50%",
                  transform: "translateX(-50%)",
                }),
              }}
            >
              Notify
            </div>
          </div>
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 text-xs text-slate-500">
            {makoConfig.anchor}
          </div>
        </div>
        <div className="mt-4 text-center text-xs text-[var(--color-text-muted)]">
          Notifications will auto-dismiss after {makoConfig.defaultTimeout / 1000}s
        </div>
      </div>
    </div>
  );
}
