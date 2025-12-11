import { create } from "zustand";
import type { ProfileMetadata } from "../lib/tauri";
import {
  listProfiles,
  saveProfile,
  deleteProfile,
  applyProfile,
  renameProfile,
  getActiveProfileId,
} from "../lib/tauri";

interface ProfileStore {
  profiles: ProfileMetadata[];
  activeProfileId: string | null;
  loading: boolean;
  error: string | null;

  fetchProfiles: () => Promise<void>;
  createProfile: (name: string) => Promise<string>;
  switchProfile: (id: string) => Promise<void>;
  removeProfile: (id: string) => Promise<void>;
  renameProfile: (id: string, newName: string) => Promise<void>;
}

export const useProfileStore = create<ProfileStore>((set, get) => ({
  profiles: [],
  activeProfileId: null,
  loading: false,
  error: null,

  fetchProfiles: async () => {
    set({ loading: true, error: null });
    try {
      const [profiles, activeId] = await Promise.all([
        listProfiles(),
        getActiveProfileId(),
      ]);
      set({ profiles, activeProfileId: activeId, loading: false });
    } catch (err) {
      set({ error: String(err), loading: false });
    }
  },

  createProfile: async (name: string) => {
    set({ loading: true, error: null });
    try {
      const id = await saveProfile(name);
      await get().fetchProfiles();
      return id;
    } catch (err) {
      set({ error: String(err), loading: false });
      throw err;
    }
  },

  switchProfile: async (id: string) => {
    set({ loading: true, error: null });
    try {
      await applyProfile(id);
      set({ activeProfileId: id, loading: false });
    } catch (err) {
      set({ error: String(err), loading: false });
      throw err;
    }
  },

  removeProfile: async (id: string) => {
    set({ loading: true, error: null });
    try {
      await deleteProfile(id);
      await get().fetchProfiles();
    } catch (err) {
      set({ error: String(err), loading: false });
      throw err;
    }
  },

  renameProfile: async (id: string, newName: string) => {
    set({ loading: true, error: null });
    try {
      await renameProfile(id, newName);
      await get().fetchProfiles();
    } catch (err) {
      set({ error: String(err), loading: false });
      throw err;
    }
  },
}));
