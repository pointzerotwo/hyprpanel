import { useConfigStore } from "../../stores/configStore";
import { Slider } from "../controls/Slider";
import { ColorPicker } from "../controls/ColorPicker";

export function MakoAppearanceEditor() {
  const { makoConfig, updateMakoConfig } = useConfigStore();

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-[var(--color-text-primary)] mb-6">
          Notification Appearance
        </h2>
        <p className="text-sm text-[var(--color-text-secondary)] mb-6">
          Configure how notifications look on your desktop.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <ColorPicker
          label="Background Color"
          value={makoConfig.backgroundColor}
          onChange={(backgroundColor) => updateMakoConfig({ backgroundColor })}
        />

        <ColorPicker
          label="Text Color"
          value={makoConfig.textColor}
          onChange={(textColor) => updateMakoConfig({ textColor })}
        />

        <ColorPicker
          label="Border Color"
          value={makoConfig.borderColor}
          onChange={(borderColor) => updateMakoConfig({ borderColor })}
        />
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-[var(--color-text-primary)]">
          Font
        </label>
        <input
          type="text"
          value={makoConfig.font}
          onChange={(e) => updateMakoConfig({ font: e.target.value })}
          className="w-full px-3 py-2 rounded-lg bg-[var(--color-surface)] text-[var(--color-text-primary)] text-sm border border-[var(--color-glass-border)] focus:border-[var(--color-accent)] focus:outline-none transition-colors"
          placeholder="monospace 12"
        />
      </div>

      <Slider
        label="Border Size"
        value={makoConfig.borderSize}
        min={0}
        max={10}
        onChange={(borderSize) => updateMakoConfig({ borderSize })}
        unit="px"
      />

      <Slider
        label="Border Radius"
        value={makoConfig.borderRadius}
        min={0}
        max={30}
        onChange={(borderRadius) => updateMakoConfig({ borderRadius })}
        unit="px"
      />

      <Slider
        label="Width"
        value={makoConfig.width}
        min={200}
        max={500}
        step={10}
        onChange={(width) => updateMakoConfig({ width })}
        unit="px"
      />

      <Slider
        label="Padding"
        value={makoConfig.padding}
        min={0}
        max={30}
        onChange={(padding) => updateMakoConfig({ padding })}
        unit="px"
      />

      <Slider
        label="Margin"
        value={makoConfig.margin}
        min={0}
        max={30}
        onChange={(margin) => updateMakoConfig({ margin })}
        unit="px"
      />

      {/* Notification Preview */}
      <div className="mt-8 p-6 rounded-xl bg-[var(--color-surface)] border border-[var(--color-glass-border)]">
        <h3 className="text-sm font-medium text-[var(--color-text-secondary)] mb-4">
          Preview
        </h3>
        <div className="flex justify-end">
          <div
            className="shadow-lg"
            style={{
              width: `${Math.min(makoConfig.width, 350)}px`,
              backgroundColor: makoConfig.backgroundColor,
              color: makoConfig.textColor,
              border: `${makoConfig.borderSize}px solid ${makoConfig.borderColor}`,
              borderRadius: `${makoConfig.borderRadius}px`,
              padding: `${makoConfig.padding}px`,
              margin: `${makoConfig.margin}px`,
            }}
          >
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-purple-500 flex items-center justify-center text-white text-xs">
                App
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm truncate">
                  Notification Title
                </div>
                <div className="text-xs opacity-80 mt-1">
                  This is a sample notification message that might be a bit longer.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
