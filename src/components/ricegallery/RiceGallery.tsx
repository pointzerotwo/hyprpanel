import { useState, useEffect } from "react";
import { RepoCard } from "./RepoCard";
import { RepoDetail } from "./RepoDetail";
import { Dropdown } from "../controls/Dropdown";
import {
  searchHyprlandDotfiles,
  type GitHubRepo,
} from "../../lib/github";

type SortOption = "stars" | "updated";

export function RiceGallery() {
  const [repos, setRepos] = useState<GitHubRepo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("stars");
  const [selectedRepo, setSelectedRepo] = useState<GitHubRepo | null>(null);

  useEffect(() => {
    loadRepos();
  }, [sortBy]);

  const loadRepos = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await searchHyprlandDotfiles("", sortBy, 30);
      setRepos(data);
    } catch (err) {
      setError("Failed to load repositories. Check your internet connection.");
      console.error("Failed to load repos:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      loadRepos();
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await searchHyprlandDotfiles(searchQuery, sortBy, 30);
      setRepos(data);
    } catch (err) {
      setError("Search failed. Please try again.");
      console.error("Search failed:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  // If a repo is selected, show the detail view
  if (selectedRepo) {
    return (
      <RepoDetail
        repo={selectedRepo}
        onBack={() => setSelectedRepo(null)}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-semibold text-[var(--color-text-primary)] mb-2">
          Rice Gallery
        </h2>
        <p className="text-sm text-[var(--color-text-secondary)]">
          Browse Hyprland dotfiles from the community. Preview and install configs directly.
        </p>
      </div>

      {/* Search and Sort */}
      <div className="flex flex-col sm:flex-row gap-4">
        {/* Search */}
        <div className="relative flex-1">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-muted)]"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search dotfiles..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[var(--color-surface)] border border-[var(--color-glass-border)] text-sm text-[var(--color-text-primary)] placeholder-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]/50"
          />
        </div>

        {/* Sort */}
        <Dropdown
          value={sortBy}
          options={[
            { value: "stars", label: "Most Stars" },
            { value: "updated", label: "Recently Updated" },
          ]}
          onChange={setSortBy}
        />
      </div>

      {/* Results Count */}
      {!loading && !error && (
        <div className="text-sm text-[var(--color-text-muted)]">
          {repos.length} repositor{repos.length !== 1 ? "ies" : "y"} found
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="w-8 h-8 border-2 border-[var(--color-accent)] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : error ? (
        <div className="text-center py-12">
          <svg
            className="w-12 h-12 mx-auto text-[var(--color-text-muted)] mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
          <p className="text-[var(--color-text-secondary)] mb-4">{error}</p>
          <button
            onClick={loadRepos}
            className="px-4 py-2 rounded-lg bg-[var(--color-accent)] text-white text-sm font-medium hover:bg-[var(--color-accent-hover)] transition-colors"
          >
            Retry
          </button>
        </div>
      ) : repos.length === 0 ? (
        <div className="text-center py-12">
          <svg
            className="w-12 h-12 mx-auto text-[var(--color-text-muted)] mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <p className="text-[var(--color-text-secondary)]">
            No repositories found matching your search
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {repos.map((repo) => (
            <RepoCard
              key={repo.id}
              repo={repo}
              onSelect={setSelectedRepo}
            />
          ))}
        </div>
      )}
    </div>
  );
}
