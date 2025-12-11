import { create } from "zustand";

export type AppType = "hyprland" | "waybar" | "mako" | "terminal";

export type HyprlandSection = "animations" | "decorations" | "gaps" | "blur" | "colors" | "wallpaper";
export type WaybarSection = "general" | "style" | "modules";
export type MakoSection = "appearance" | "behavior";
export type TerminalSection = "kitty";

export type ConfigSection = HyprlandSection | WaybarSection | MakoSection | TerminalSection;

export type AppTab = "appearance" | "keybinds" | "windows" | "apps" | "marketplace";

export interface HyprlandConfig {
  animations: {
    enabled: boolean;
    speed: number;
    curve: "default" | "linear" | "ease" | "ease-in" | "ease-out" | "ease-in-out";
    windowsSpeed: number;
    fadeSpeed: number;
    workspacesSpeed: number;
  };
  decorations: {
    rounding: number;
    opacity: number;
    shadow: boolean;
    shadowRange: number;
    shadowOffset: [number, number];
  };
  gaps: {
    inner: number;
    outer: number;
  };
  blur: {
    enabled: boolean;
    size: number;
    passes: number;
    noise: number;
    contrast: number;
    brightness: number;
    special: boolean;
  };
}

export interface WaybarStyle {
  fontFamily: string;
  fontSize: number;
  backgroundColor: string;
  foregroundColor: string;
  borderRadius: number;
  padding: number;
  margin: number;
}

export interface MakoConfig {
  backgroundColor: string;
  textColor: string;
  borderColor: string;
  borderSize: number;
  borderRadius: number;
  width: number;
  height: number;
  margin: number;
  padding: number;
  font: string;
  defaultTimeout: number;
  anchor: string;
}

interface ConfigStore {
  activeApp: AppType;
  activeTab: AppTab;
  activeSection: ConfigSection;
  showMarketplace: boolean;
  showSettings: boolean;

  hyprlandConfig: HyprlandConfig;
  waybarStyle: WaybarStyle;
  makoConfig: MakoConfig;

  hasUnsavedChanges: boolean;

  setActiveApp: (app: AppType) => void;
  setActiveTab: (tab: AppTab) => void;
  setActiveSection: (section: ConfigSection) => void;
  setShowMarketplace: (show: boolean) => void;
  setShowSettings: (show: boolean) => void;

  updateHyprlandConfig: <K extends keyof HyprlandConfig>(
    section: K,
    values: Partial<HyprlandConfig[K]>
  ) => void;
  setHyprlandConfig: (config: HyprlandConfig) => void;

  updateWaybarStyle: (values: Partial<WaybarStyle>) => void;
  setWaybarStyle: (style: WaybarStyle) => void;

  updateMakoConfig: (values: Partial<MakoConfig>) => void;
  setMakoConfig: (config: MakoConfig) => void;

  markSaved: () => void;
}

const defaultHyprlandConfig: HyprlandConfig = {
  animations: {
    enabled: true,
    speed: 7,
    curve: "default",
    windowsSpeed: 7,
    fadeSpeed: 7,
    workspacesSpeed: 6,
  },
  decorations: {
    rounding: 10,
    opacity: 1.0,
    shadow: true,
    shadowRange: 4,
    shadowOffset: [1, 1],
  },
  gaps: {
    inner: 5,
    outer: 20,
  },
  blur: {
    enabled: true,
    size: 8,
    passes: 1,
    noise: 0.0117,
    contrast: 0.8916,
    brightness: 0.8172,
    special: true,  // Required for waybar and layer surfaces
  },
};

const defaultWaybarStyle: WaybarStyle = {
  fontFamily: "monospace",
  fontSize: 12,
  backgroundColor: "#1f1f28",
  foregroundColor: "#dcd7ba",
  borderRadius: 0,
  padding: 0,
  margin: 0,
};

const defaultMakoConfig: MakoConfig = {
  backgroundColor: "#1f1f28",
  textColor: "#dcd7ba",
  borderColor: "#dcd7ba",
  borderSize: 2,
  borderRadius: 8,
  width: 300,
  height: 100,
  margin: 10,
  padding: 10,
  font: "monospace 12",
  defaultTimeout: 5000,
  anchor: "top-right",
};

export const useConfigStore = create<ConfigStore>((set) => ({
  activeApp: "hyprland",
  activeTab: "appearance",
  activeSection: "animations",
  showMarketplace: false,
  showSettings: false,

  hyprlandConfig: defaultHyprlandConfig,
  waybarStyle: defaultWaybarStyle,
  makoConfig: defaultMakoConfig,

  hasUnsavedChanges: false,

  setActiveApp: (app) => {
    const defaultSection: Record<AppType, ConfigSection> = {
      hyprland: "animations",
      waybar: "style",
      mako: "appearance",
      terminal: "kitty",
    };
    set({ activeApp: app, activeSection: defaultSection[app], showMarketplace: false, showSettings: false });
  },

  setActiveTab: (tab) => set({ activeTab: tab }),
  setActiveSection: (section) => set({ activeSection: section, showMarketplace: false, showSettings: false }),
  setShowMarketplace: (show) => set({ showMarketplace: show, showSettings: false }),
  setShowSettings: (show) => set({ showSettings: show, showMarketplace: false }),

  updateHyprlandConfig: (section, values) =>
    set((state) => ({
      hyprlandConfig: {
        ...state.hyprlandConfig,
        [section]: { ...state.hyprlandConfig[section], ...values },
      },
      hasUnsavedChanges: true,
    })),

  setHyprlandConfig: (config) => set({ hyprlandConfig: config, hasUnsavedChanges: false }),

  updateWaybarStyle: (values) =>
    set((state) => ({
      waybarStyle: { ...state.waybarStyle, ...values },
      hasUnsavedChanges: true,
    })),

  setWaybarStyle: (style) => set({ waybarStyle: style, hasUnsavedChanges: false }),

  updateMakoConfig: (values) =>
    set((state) => ({
      makoConfig: { ...state.makoConfig, ...values },
      hasUnsavedChanges: true,
    })),

  setMakoConfig: (config) => set({ makoConfig: config, hasUnsavedChanges: false }),

  markSaved: () => set({ hasUnsavedChanges: false }),
}));
