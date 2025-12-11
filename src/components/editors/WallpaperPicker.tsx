import { useState, useEffect } from "react";
import { convertFileSrc } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import { toast } from "../ui/Toast";
import {
  listWallpapers,
  getCurrentWallpaper,
  setWallpaper,
  type WallpaperInfo,
} from "../../lib/tauri";

export function WallpaperPicker() {
  const [wallpapers, setWallpapers] = useState<WallpaperInfo[]>([]);
  const [currentWallpaper, setCurrentWallpaper] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState<string | null>(null);

  useEffect(() => {
    loadWallpapers();
  }, []);

  const loadWallpapers = async () => {
    setLoading(true);
    try {
      const [wallpaperList, current] = await Promise.all([
        listWallpapers(),
        getCurrentWallpaper(),
      ]);
      setWallpapers(wallpaperList);
      setCurrentWallpaper(current);
    } catch (error) {
      console.error("Failed to load wallpapers:", error);
      toast.error("Failed to load wallpapers");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectWallpaper = async (path: string) => {
    setApplying(path);
    try {
      await setWallpaper(path);
      setCurrentWallpaper(path);
      toast.success("Wallpaper applied!");
    } catch (error) {
      toast.error(`Failed to set wallpaper: ${error}`);
    } finally {
      setApplying(null);
    }
  };

  const handleBrowse = async () => {
    try {
      const path = await open({
        filters: [
          {
            name: "Images",
            extensions: ["jpg", "jpeg", "png", "gif", "webp", "bmp"],
          },
        ],
        multiple: false,
      });

      if (path && typeof path === "string") {
        await handleSelectWallpaper(path);
        // Add to list if not already there
        if (!wallpapers.some((w) => w.path === path)) {
          const name = path.split("/").pop() || path;
          setWallpapers((prev) => [...prev, { path, name }]);
        }
      }
    } catch (error) {
      toast.error(`Failed to browse: ${error}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-[var(--color-text-primary)] mb-2">
            Wallpaper
          </h2>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Choose a wallpaper from your collection or browse for a new one.
          </p>
        </div>
        <button
          onClick={handleBrowse}
          className="px-4 py-2 rounded-lg text-sm font-medium bg-[var(--color-accent)] text-white hover:bg-[var(--color-accent-hover)] transition-all duration-200 flex items-center gap-2"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
          Browse...
        </button>
      </div>

      {/* Current Wallpaper */}
      {currentWallpaper && (
        <div className="p-4 rounded-xl bg-[var(--color-surface)] border border-[var(--color-glass-border)]">
          <div className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider mb-3">
            Current Wallpaper
          </div>
          <div className="flex items-center gap-4">
            <div className="w-24 h-16 rounded-lg overflow-hidden bg-[var(--color-surface-hover)]">
              <img
                src={convertFileSrc(currentWallpaper)}
                alt="Current wallpaper"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-[var(--color-text-primary)] truncate">
                {currentWallpaper.split("/").pop()}
              </p>
              <p className="text-xs text-[var(--color-text-muted)] truncate">
                {currentWallpaper}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Wallpaper Grid */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="aspect-video rounded-xl skeleton"
            />
          ))}
        </div>
      ) : wallpapers.length === 0 ? (
        <div className="text-center py-12">
          <svg
            className="w-16 h-16 mx-auto text-[var(--color-text-muted)] mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
          <p className="text-[var(--color-text-secondary)] mb-2">
            No wallpapers found
          </p>
          <p className="text-sm text-[var(--color-text-muted)] mb-4">
            Add wallpapers to ~/Pictures/Wallpapers or browse for images
          </p>
          <button
            onClick={handleBrowse}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-[var(--color-accent)] text-white hover:bg-[var(--color-accent-hover)] transition-colors"
          >
            Browse for Wallpaper
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {wallpapers.map((wallpaper) => (
            <button
              key={wallpaper.path}
              onClick={() => handleSelectWallpaper(wallpaper.path)}
              disabled={applying !== null}
              className={`group relative aspect-video rounded-xl overflow-hidden transition-all duration-200 ${
                currentWallpaper === wallpaper.path
                  ? "ring-2 ring-[var(--color-accent)] ring-offset-2 ring-offset-[var(--color-surface)]"
                  : "hover:scale-[1.02]"
              } ${applying === wallpaper.path ? "opacity-50" : ""}`}
            >
              <img
                src={convertFileSrc(wallpaper.path)}
                alt={wallpaper.name}
                className="w-full h-full object-cover"
                loading="lazy"
              />

              {/* Hover overlay */}
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center">
                {applying === wallpaper.path ? (
                  <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <svg
                    className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                )}
              </div>

              {/* Current indicator */}
              {currentWallpaper === wallpaper.path && (
                <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[var(--color-accent)] flex items-center justify-center">
                  <svg
                    className="w-4 h-4 text-white"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
              )}

              {/* Name tooltip */}
              <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                <p className="text-xs text-white truncate">{wallpaper.name}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
