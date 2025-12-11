import { useState, useEffect } from "react";
import { InstallDialog } from "./InstallDialog";
import {
  detectConfigs,
  getReadme,
  extractImagesFromReadme,
  getRawFileContent,
  type GitHubRepo,
  type DetectedConfig,
} from "../../lib/github";

interface RepoDetailProps {
  repo: GitHubRepo;
  onBack: () => void;
}

export function RepoDetail({ repo, onBack }: RepoDetailProps) {
  const [configs, setConfigs] = useState<DetectedConfig[]>([]);
  const [screenshots, setScreenshots] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFile, setSelectedFile] = useState<{
    path: string;
    content: string;
  } | null>(null);
  const [loadingFile, setLoadingFile] = useState(false);
  const [showInstall, setShowInstall] = useState(false);

  useEffect(() => {
    loadRepoData();
  }, [repo]);

  const loadRepoData = async () => {
    setLoading(true);
    try {
      // Detect configs and get README in parallel
      const [detectedConfigs, readme] = await Promise.all([
        detectConfigs(repo.owner.login, repo.name),
        getReadme(repo.owner.login, repo.name, repo.default_branch),
      ]);

      setConfigs(detectedConfigs);

      // Extract screenshots from README
      if (readme) {
        const images = extractImagesFromReadme(readme);
        // Convert relative URLs to absolute
        const absoluteImages = images.map((img) => {
          if (img.startsWith("http")) return img;
          return `https://raw.githubusercontent.com/${repo.owner.login}/${repo.name}/${repo.default_branch}/${img}`;
        });
        setScreenshots(absoluteImages.slice(0, 4)); // Limit to 4 screenshots
      }
    } catch (err) {
      console.error("Failed to load repo data:", err);
    } finally {
      setLoading(false);
    }
  };

  const loadFileContent = async (configPath: string, fileName: string) => {
    setLoadingFile(true);
    try {
      const fullPath = `${configPath}/${fileName}`;
      const content = await getRawFileContent(
        repo.owner.login,
        repo.name,
        repo.default_branch,
        fullPath
      );
      setSelectedFile({ path: fullPath, content });
    } catch (err) {
      console.error("Failed to load file:", err);
    } finally {
      setLoadingFile(false);
    }
  };

  const configTypeLabels: Record<string, string> = {
    hyprland: "Hyprland",
    waybar: "Waybar",
    mako: "Mako",
    kitty: "Kitty",
  };

  const configTypeColors: Record<string, string> = {
    hyprland: "bg-cyan-500/20 text-cyan-400",
    waybar: "bg-purple-500/20 text-purple-400",
    mako: "bg-amber-500/20 text-amber-400",
    kitty: "bg-pink-500/20 text-pink-400",
  };

  return (
    <div className="space-y-6">
      {/* Back button and header */}
      <div className="flex items-start gap-4">
        <button
          onClick={onBack}
          className="p-2 rounded-lg hover:bg-[var(--color-surface-hover)] transition-colors"
        >
          <svg
            className="w-5 h-5 text-[var(--color-text-secondary)]"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 19l-7-7 7-7"
            />
          </svg>
        </button>

        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <img
              src={repo.owner.avatar_url}
              alt={repo.owner.login}
              className="w-10 h-10 rounded-lg"
            />
            <div>
              <h2 className="text-xl font-semibold text-[var(--color-text-primary)]">
                {repo.name}
              </h2>
              <p className="text-sm text-[var(--color-text-muted)]">
                by {repo.owner.login}
              </p>
            </div>
          </div>
          <p className="text-sm text-[var(--color-text-secondary)]">
            {repo.description || "No description provided"}
          </p>
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <a
            href={repo.html_url}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-lg bg-[var(--color-surface)] text-[var(--color-text-primary)] text-sm font-medium hover:bg-[var(--color-surface-hover)] transition-colors flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
            </svg>
            GitHub
          </a>
          {configs.length > 0 && (
            <button
              onClick={() => setShowInstall(true)}
              className="px-4 py-2 rounded-lg bg-[var(--color-accent)] text-white text-sm font-medium hover:bg-[var(--color-accent-hover)] transition-colors flex items-center gap-2"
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
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                />
              </svg>
              Install
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="w-8 h-8 border-2 border-[var(--color-accent)] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <>
          {/* Screenshots */}
          {screenshots.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-[var(--color-text-primary)] mb-3">
                Screenshots
              </h3>
              <div className="grid grid-cols-2 gap-3">
                {screenshots.map((url, i) => (
                  <a
                    key={i}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block aspect-video rounded-lg overflow-hidden bg-[var(--color-surface)] hover:ring-2 hover:ring-[var(--color-accent)] transition-all"
                  >
                    <img
                      src={url}
                      alt={`Screenshot ${i + 1}`}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = "none";
                      }}
                    />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Detected Configs */}
          <div>
            <h3 className="text-sm font-medium text-[var(--color-text-primary)] mb-3">
              Detected Configurations
            </h3>
            {configs.length === 0 ? (
              <p className="text-sm text-[var(--color-text-muted)]">
                No standard config files detected in this repository.
              </p>
            ) : (
              <div className="space-y-3">
                {configs.map((config) => (
                  <div
                    key={config.type}
                    className="glass-card p-4"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <span
                        className={`px-2 py-0.5 text-xs font-medium rounded ${configTypeColors[config.type]}`}
                      >
                        {configTypeLabels[config.type]}
                      </span>
                      <span className="text-xs text-[var(--color-text-muted)]">
                        {config.path}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {config.files.map((file) => (
                        <button
                          key={file}
                          onClick={() => loadFileContent(config.path, file)}
                          className="px-3 py-1.5 text-xs rounded-lg bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] transition-colors"
                        >
                          {file}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* File Preview */}
          {selectedFile && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-medium text-[var(--color-text-primary)]">
                  {selectedFile.path}
                </h3>
                <button
                  onClick={() => setSelectedFile(null)}
                  className="text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
                >
                  Close
                </button>
              </div>
              <div className="glass-card p-4 max-h-96 overflow-auto">
                {loadingFile ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="w-6 h-6 border-2 border-[var(--color-accent)] border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : (
                  <pre className="text-xs text-[var(--color-text-secondary)] whitespace-pre-wrap font-mono">
                    {selectedFile.content}
                  </pre>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* Install Dialog */}
      {showInstall && (
        <InstallDialog
          repo={repo}
          configs={configs}
          onClose={() => setShowInstall(false)}
        />
      )}
    </div>
  );
}
