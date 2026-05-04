import { create } from "zustand";
import type { Folder } from "../types";
import * as foldersDb from "../lib/folders";

interface FolderState {
  folders: Folder[];
  selectedId: string | null;
  expandedIds: Set<string>;

  load: () => Promise<void>;
  select: (id: string | null) => void;
  toggle: (id: string) => void;
  addFolder: (name: string, parentId: string | null) => Promise<Folder>;
  rename: (id: string, name: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
  move: (id: string, newParentId: string | null) => Promise<void>;
  reorder: (id: string, newOrder: number) => Promise<void>;
}

function genId(): string {
  return `f-${crypto.randomUUID()}`;
}

export const useFolderStore = create<FolderState>((set, get) => ({
  folders: [],
  selectedId: null,
  expandedIds: new Set<string>(),

  async load() {
    const folders = await foldersDb.getAllFolders();
    set({ folders });
  },

  select(id) {
    set({ selectedId: id });
  },

  toggle(id) {
    const next = new Set(get().expandedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    set({ expandedIds: next });
  },

  async addFolder(name, parentId) {
    const folder = await foldersDb.createFolder(genId(), name.trim(), parentId);
    set((s) => ({ folders: [...s.folders, folder] }));
    // 부모가 있으면 자동 펼침
    if (parentId) {
      const next = new Set(get().expandedIds);
      next.add(parentId);
      set({ expandedIds: next });
    }
    return folder;
  },

  async rename(id, name) {
    await foldersDb.renameFolder(id, name.trim());
    set((s) => ({
      folders: s.folders.map((f) =>
        f.id === id ? { ...f, name: name.trim(), updatedAt: new Date().toISOString() } : f,
      ),
    }));
  },

  async remove(id) {
    await foldersDb.deleteFolder(id);
    // 삭제된 폴더와 그 하위 폴더 id 수집
    const removed = new Set<string>();
    const collect = (parentId: string) => {
      removed.add(parentId);
      get().folders.filter((f) => f.parentId === parentId).forEach((f) => collect(f.id));
    };
    collect(id);

    set((s) => ({
      folders: s.folders.filter((f) => !removed.has(f.id)),
      selectedId: removed.has(s.selectedId ?? "") ? null : s.selectedId,
    }));
  },

  async move(id, newParentId) {
    const order = await foldersDb.moveFolder(id, newParentId);
    const now = new Date().toISOString();
    set((s) => ({
      folders: s.folders.map((f) =>
        f.id === id ? { ...f, parentId: newParentId, sortOrder: order, updatedAt: now } : f,
      ),
    }));
    // 새 부모 펼침
    if (newParentId) {
      const next = new Set(get().expandedIds);
      next.add(newParentId);
      set({ expandedIds: next });
    }
  },

  async reorder(id, newOrder) {
    await foldersDb.updateFolderOrder(id, newOrder);
    set((s) => ({
      folders: s.folders.map((f) =>
        f.id === id ? { ...f, sortOrder: newOrder } : f,
      ),
    }));
  },
}));
