# HyprPanel

A modern visual configuration tool for Hyprland and the Wayland desktop stack. Configure your entire rice with sliders, color pickers, and toggles instead of editing config files by hand.

## Features

- **Visual Config Editors** - Intuitive sliders, color pickers, toggles, and dropdowns
- **Multi-App Support** - Configure Hyprland, Waybar, Mako, and Kitty from one place
- **Profile Management** - Save and load complete rice configurations instantly
- **Automatic Backups** - Every change creates a timestamped backup with one-click restore
- **Import/Export** - Share your configs as JSON files with the community
- **Wallpaper Picker** - Browse and apply wallpapers from multiple sources
- **Glassmorphism UI** - Beautiful modern interface with blur effects

## Supported Applications

| Application | What You Can Configure |
|-------------|----------------------|
| **Hyprland** | Animations, decorations, gaps, blur effects |
| **Waybar** | Status bar styling |
| **Mako** | Notification appearance and behavior |
| **Kitty** | Terminal font, colors, opacity, cursor |

## Installation

### Prerequisites

**Arch Linux**
```bash
sudo pacman -S webkit2gtk-4.1 base-devel rust bun
```

**Ubuntu/Debian**
```bash
sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file \
  libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev
```

**Fedora**
```bash
sudo dnf install webkit2gtk4.1-devel openssl-devel curl wget file \
  libappindicator-gtk3-devel librsvg2-devel
```

### Build from Source

```bash
git clone https://github.com/pointzerotwo/hyprpanel.git
cd hyprpanel
bun install
bun run tauri build
```

The built binary will be in `src-tauri/target/release/`.

## Development

```bash
# Install dependencies
bun install

# Run in development mode with hot reload
bun run tauri dev

# Build for production
bun run tauri build
```

## Project Structure

```
hyprpanel/
├── src/                    # React frontend
│   ├── components/
│   │   ├── layout/         # Header, Sidebar, EditorPane, ActionBar
│   │   ├── editors/        # Config editors for each application
│   │   ├── controls/       # Reusable UI controls (Slider, Toggle, ColorPicker)
│   │   └── profiles/       # Profile management UI
│   ├── stores/             # Zustand state management
│   └── lib/                # Tauri IPC helpers
├── src-tauri/              # Rust backend
│   └── src/
│       ├── config/         # Config file parsers
│       ├── profiles.rs     # Profile storage
│       └── lib.rs          # Tauri commands
└── package.json
```

## Config Locations

HyprPanel reads and writes to standard config locations:

| Application | Config Path |
|-------------|-------------|
| Hyprland | `~/.config/hypr/looknfeel.conf` |
| Waybar | `~/.config/waybar/config.jsonc`, `~/.config/waybar/style.css` |
| Mako | `~/.config/mako/config` |
| Kitty | `~/.config/kitty/kitty.conf` |

App data is stored in `~/.config/hyprpanel/` (profiles, backups, settings).

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS, Zustand
- **Backend**: Rust, Tauri 2.0
- **Build**: Vite, Bun

## Roadmap

- [ ] Theme marketplace with GitHub integration
- [ ] Additional app support (Rofi, Dunst, etc.)
- [ ] Live preview mode
- [ ] Community theme sharing
