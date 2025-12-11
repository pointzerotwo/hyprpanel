# HyprPanel TODO

## Phase 3: Marketplace (Incomplete)

### GitHub API Integration
- [ ] Add `reqwest` crate for HTTP requests
- [ ] Create GitHub API client in Rust backend
- [ ] Fetch theme registry from `hyprpanel-marketplace` repo
- [ ] Parse theme manifests from GitHub raw URLs
- [ ] Download theme bundles on install
- [ ] Cache marketplace data locally
- [ ] Handle rate limiting and errors gracefully

### Marketplace Repository Structure
```
hyprpanel-marketplace/
├── registry.json           # Index of all themes
├── themes/
│   └── catppuccin-mocha/
│       ├── manifest.json   # Theme metadata
│       ├── hyprland.conf   # Hyprland config
│       ├── waybar/         # Waybar configs
│       ├── mako/           # Mako config
│       └── screenshots/    # Preview images
```

### Future Marketplace Features
- [ ] Theme screenshots fetched from GitHub
- [ ] User ratings/reviews (would need backend service)
- [ ] Theme versioning and updates
- [ ] Contribution workflow (export → PR)
