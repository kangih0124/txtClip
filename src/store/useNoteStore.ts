import { create } from "zustand";
import type { Note } from "../types";
import * as notesDb from "../lib/notes";

interface NoteState {
  notes: Note[];
  loadingFolderId: string | null;

  loadByFolder: (folderId: string) => Promise<void>;
  clear: () => void;
  addNote: (title: string | null, body: string, folderId: string) => Promise<Note>;
  update: (
    id: string,
    title: string | null,
    body: string,
    folderId: string,
    prevTitleAuto: boolean,
  ) => Promise<void>;
  remove: (id: string) => Promise<void>;
  moveNote: (id: string, newFolderId: string) => Promise<void>;
  reorder: (id: string, newOrder: number) => Promise<void>;
}

export const useNoteStore = create<NoteState>((set) => {
  let loadVersion = 0;

  return {
  notes: [],
  loadingFolderId: null,

  async loadByFolder(folderId) {
    const currentVersion = ++loadVersion;
    set({ loadingFolderId: folderId });
    const notes = await notesDb.getNotesByFolder(folderId);
    // 로딩 중 폴더가 바뀌었으면 무시 (버전 카운터로 정확히 판별)
    if (currentVersion === loadVersion) {
      set({ notes, loadingFolderId: null });
    }
  },

  clear() {
    set({ notes: [], loadingFolderId: null });
  },

  async addNote(title, body, folderId) {
    const id = `n-${crypto.randomUUID()}`;
    const note = await notesDb.createNote(id, title, body, folderId);
    set((s) => ({ notes: [...s.notes, note] }));
    return note;
  },

  async update(id, title, body, folderId, prevTitleAuto) {
    const result = await notesDb.updateNote(id, title, body, folderId, prevTitleAuto);
    const now = new Date().toISOString();
    set((s) => ({
      notes: s.notes.map((n) =>
        n.id === id
          ? { ...n, title: result.title, titleAuto: result.titleAuto, body, folderId, updatedAt: now }
          : n,
      ),
    }));
  },

  async remove(id) {
    await notesDb.deleteNote(id);
    set((s) => ({ notes: s.notes.filter((n) => n.id !== id) }));
  },

  async moveNote(id, newFolderId) {
    await notesDb.moveNote(id, newFolderId);
    // 이동한 노트는 현재 목록에서 제거 (다른 폴더로 갔으므로)
    set((s) => ({ notes: s.notes.filter((n) => n.id !== id) }));
  },

  async reorder(id, newOrder) {
    await notesDb.updateNoteOrder(id, newOrder);
    set((s) => ({
      notes: s.notes.map((n) =>
        n.id === id ? { ...n, sortOrder: newOrder } : n,
      ),
    }));
  },
};
});
