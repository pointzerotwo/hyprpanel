import { useConfigStore } from "../../stores/configStore";
import { Slider } from "../controls/Slider";

export function GapsEditor() {
  const { hyprlandConfig, updateHyprlandConfig } = useConfigStore();
  const { gaps } = hyprlandConfig;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-[var(--color-text-primary)] mb-6">
          Gaps & Spacing
        </h2>
        <p className="text-sm text-[var(--color-text-secondary)] mb-6">
          Configure the spacing between windows and screen edges.
        </p>
      </div>

      <Slider
        label="Inner Gaps"
        value={gaps.inner}
        min={0}
        max={50}
        onChange={(inner) => updateHyprlandConfig("gaps", { inner })}
        unit="px"
      />

      <Slider
        label="Outer Gaps"
        value={gaps.outer}
        min={0}
        max={100}
        onChange={(outer) => updateHyprlandConfig("gaps", { outer })}
        unit="px"
      />

      {/* Gaps Preview */}
      <div className="mt-8 p-6 rounded-xl bg-[var(--color-surface)] border border-[var(--color-glass-border)]">
        <h3 className="text-sm font-medium text-[var(--color-text-secondary)] mb-4">
          Preview
        </h3>
        <div
          className="relative bg-slate-800 rounded-lg overflow-hidden"
          style={{ padding: `${gaps.outer / 4}px` }}
        >
          <div
            className="grid grid-cols-2 grid-rows-2 h-32"
            style={{ gap: `${gaps.inner / 2}px` }}
          >
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="bg-gradient-to-br from-purple-500/80 to-pink-500/80 rounded flex items-center justify-center text-white text-xs"
              >
                {i}
              </div>
            ))}
          </div>
          <div className="absolute inset-0 pointer-events-none border-2 border-dashed border-[var(--color-accent)]/30 rounded-lg" />
        </div>
        <div className="mt-4 flex justify-center gap-6 text-xs text-[var(--color-text-muted)]">
          <span>Inner: {gaps.inner}px</span>
          <span>Outer: {gaps.outer}px</span>
        </div>
      </div>
    </div>
  );
}
