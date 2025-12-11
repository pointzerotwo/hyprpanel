// GitHub API integration for browsing Hyprland dotfiles repositories

export interface GitHubRepo {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  stargazers_count: number;
  forks_count: number;
  updated_at: string;
  owner: {
    login: string;
    avatar_url: string;
  };
  default_branch: string;
  topics: string[];
}

export interface GitHubSearchResponse {
  total_count: number;
  incomplete_results: boolean;
  items: GitHubRepo[];
}

export interface GitHubContent {
  name: string;
  path: string;
  type: "file" | "dir";
  size?: number;
  download_url: string | null;
  html_url: string;
}

export interface DetectedConfig {
  type: "hyprland" | "waybar" | "mako" | "kitty";
  path: string;
  files: string[];
}

// Common config paths to look for in repos
const CONFIG_PATTERNS: Record<string, { paths: string[]; files: string[] }> = {
  hyprland: {
    paths: [".config/hypr", "hypr", "config/hypr"],
    files: ["hyprland.conf", "looknfeel.conf", "*.conf"],
  },
  waybar: {
    paths: [".config/waybar", "waybar", "config/waybar"],
    files: ["config", "config.jsonc", "style.css"],
  },
  mako: {
    paths: [".config/mako", "mako", "config/mako"],
    files: ["config"],
  },
  kitty: {
    paths: [".config/kitty", "kitty", "config/kitty"],
    files: ["kitty.conf"],
  },
};

/**
 * Search GitHub repositories with the hyprland-dotfiles topic
 */
export async function searchHyprlandDotfiles(
  query: string = "",
  sort: "stars" | "updated" = "stars",
  perPage: number = 30
): Promise<GitHubRepo[]> {
  const searchQuery = query
    ? `${query} topic:hyprland-dotfiles`
    : "topic:hyprland-dotfiles";

  const url = new URL("https://api.github.com/search/repositories");
  url.searchParams.set("q", searchQuery);
  url.searchParams.set("sort", sort);
  url.searchParams.set("per_page", perPage.toString());

  const response = await fetch(url.toString(), {
    headers: {
      Accept: "application/vnd.github.v3+json",
      "User-Agent": "HyprPanel",
    },
  });

  if (!response.ok) {
    throw new Error(`GitHub API error: ${response.status}`);
  }

  const data: GitHubSearchResponse = await response.json();
  return data.items;
}

/**
 * Get contents of a directory in a repository
 */
export async function getRepoContents(
  owner: string,
  repo: string,
  path: string = ""
): Promise<GitHubContent[]> {
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${path}`;

  const response = await fetch(url, {
    headers: {
      Accept: "application/vnd.github.v3+json",
      "User-Agent": "HyprPanel",
    },
  });

  if (!response.ok) {
    if (response.status === 404) {
      return [];
    }
    throw new Error(`GitHub API error: ${response.status}`);
  }

  const data = await response.json();
  return Array.isArray(data) ? data : [data];
}

/**
 * Get raw file content from a repository
 */
export async function getRawFileContent(
  owner: string,
  repo: string,
  branch: string,
  path: string
): Promise<string> {
  const url = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${path}`;

  const response = await fetch(url, {
    headers: {
      "User-Agent": "HyprPanel",
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch file: ${response.status}`);
  }

  return response.text();
}

/**
 * Detect which config types are available in a repository
 */
export async function detectConfigs(
  owner: string,
  repo: string
): Promise<DetectedConfig[]> {
  const detected: DetectedConfig[] = [];

  // Get root contents first
  const rootContents = await getRepoContents(owner, repo);
  const rootDirs = rootContents
    .filter((c) => c.type === "dir")
    .map((c) => c.name);

  for (const [configType, patterns] of Object.entries(CONFIG_PATTERNS)) {
    for (const basePath of patterns.paths) {
      // Check if the path exists
      const pathParts = basePath.split("/");
      let exists = false;

      if (pathParts[0] === ".config" && rootDirs.includes(".config")) {
        // Check inside .config
        try {
          const configContents = await getRepoContents(owner, repo, ".config");
          exists = configContents.some(
            (c) => c.type === "dir" && c.name === pathParts[1]
          );
        } catch {
          exists = false;
        }
      } else if (rootDirs.includes(pathParts[0])) {
        exists = true;
      }

      if (exists) {
        try {
          const contents = await getRepoContents(owner, repo, basePath);
          const files = contents
            .filter((c) => c.type === "file")
            .map((c) => c.name);

          if (files.length > 0) {
            detected.push({
              type: configType as DetectedConfig["type"],
              path: basePath,
              files,
            });
            break; // Found this config type, move to next
          }
        } catch {
          // Path doesn't exist or error, continue checking
        }
      }
    }
  }

  return detected;
}

/**
 * Get README content from a repository (for screenshots)
 */
export async function getReadme(
  owner: string,
  repo: string,
  branch: string
): Promise<string | null> {
  const readmeNames = ["README.md", "readme.md", "README", "readme"];

  for (const name of readmeNames) {
    try {
      return await getRawFileContent(owner, repo, branch, name);
    } catch {
      continue;
    }
  }

  return null;
}

/**
 * Extract image URLs from README markdown
 */
export function extractImagesFromReadme(readme: string): string[] {
  const images: string[] = [];

  // Match markdown images: ![alt](url)
  const mdImageRegex = /!\[.*?\]\((.*?)\)/g;
  let match;
  while ((match = mdImageRegex.exec(readme)) !== null) {
    const url = match[1];
    if (
      url.endsWith(".png") ||
      url.endsWith(".jpg") ||
      url.endsWith(".jpeg") ||
      url.endsWith(".gif") ||
      url.endsWith(".webp")
    ) {
      images.push(url);
    }
  }

  // Match HTML images: <img src="url"
  const htmlImageRegex = /<img[^>]+src=["']([^"']+)["']/gi;
  while ((match = htmlImageRegex.exec(readme)) !== null) {
    images.push(match[1]);
  }

  return images;
}
