import { useConfigStore } from "../../stores/configStore";
import { AnimationsEditor } from "../editors/AnimationsEditor";
import { DecorationsEditor } from "../editors/DecorationsEditor";
import { GapsEditor } from "../editors/GapsEditor";
import { BlurEditor } from "../editors/BlurEditor";
import { WallpaperPicker } from "../editors/WallpaperPicker";
import { WaybarStyleEditor } from "../editors/WaybarStyleEditor";
import { MakoAppearanceEditor } from "../editors/MakoAppearanceEditor";
import { MakoBehaviorEditor } from "../editors/MakoBehaviorEditor";
import { KittyEditor } from "../editors/KittyEditor";
import { RiceGallery } from "../ricegallery/RiceGallery";
import { SettingsPage } from "../settings/SettingsPage";

export function EditorPane() {
  const { activeApp, activeSection, showMarketplace, showSettings } = useConfigStore();

  const renderEditor = () => {
    // Show Settings if active
    if (showSettings) {
      return <SettingsPage />;
    }

    // Show Rice Gallery if active
    if (showMarketplace) {
      return <RiceGallery />;
    }

    // Hyprland editors
    if (activeApp === "hyprland") {
      switch (activeSection) {
        case "animations":
          return <AnimationsEditor />;
        case "decorations":
          return <DecorationsEditor />;
        case "gaps":
          return <GapsEditor />;
        case "blur":
          return <BlurEditor />;
        case "wallpaper":
          return <WallpaperPicker />;
        case "colors":
          return (
            <div className="text-[var(--color-text-muted)] text-center py-12">
              Colors editor coming soon...
            </div>
          );
        default:
          return null;
      }
    }

    // Waybar editors
    if (activeApp === "waybar") {
      switch (activeSection) {
        case "style":
          return <WaybarStyleEditor />;
        default:
          return null;
      }
    }

    // Mako editors
    if (activeApp === "mako") {
      switch (activeSection) {
        case "appearance":
          return <MakoAppearanceEditor />;
        case "behavior":
          return <MakoBehaviorEditor />;
        default:
          return null;
      }
    }

    // Terminal editors
    if (activeApp === "terminal") {
      switch (activeSection) {
        case "kitty":
          return <KittyEditor />;
        default:
          return null;
      }
    }

    return null;
  };

  return (
    <main className="flex-1 p-6 overflow-auto">
      <div className="glass-card p-6 min-h-full">
        {renderEditor()}
      </div>
    </main>
  );
}
