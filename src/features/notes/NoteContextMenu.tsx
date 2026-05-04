import { useState, useEffect, useRef } from "react";
import { Pencil, FolderInput, Trash2 } from "lucide-react";
import type { Note } from "../../types";
import { useNoteStore } from "../../store/useNoteStore";
import { NoteDeleteDialog } from "./NoteDeleteDialog";
import { MoveDialog } from "../folders/MoveDialog";
import s from "../folders/ContextMenu.module.css";

interface Props {
  note: Note;
  x: number;
  y: number;
  onClose: () => void;
  onEdit: () => void;
}

export function NoteContextMenu({ note, x, y, onClose, onEdit }: Props) {
  const [action, setAction] = useState<"move" | "delete" | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const [pos, setPos] = useState({ x, y });
  useEffect(() => {
    const el = menuRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = x + rect.width > window.innerWidth ? window.innerWidth - rect.width - 8 : x;
    const ny = y + rect.height > window.innerHeight ? window.innerHeight - rect.height - 8 : y;
    setPos({ x: nx, y: ny });
  }, [x, y]);

  if (action === "move") {
    return (
      <MoveDialog
        title="이동할 폴더 선택"
        disableFolderId={note.folderId}
        onConfirm={(folderId) => {
          if (folderId && folderId !== note.folderId) {
            useNoteStore.getState().moveNote(note.id, folderId);
          }
          onClose();
        }}
        onCancel={onClose}
      />
    );
  }

  if (action === "delete") {
    return (
      <NoteDeleteDialog
        noteTitle={note.title}
        onConfirm={() => {
          useNoteStore.getState().remove(note.id);
          onClose();
        }}
        onCancel={onClose}
      />
    );
  }

  return (
    <>
      <div className={s.overlay} onMouseDown={onClose} />
      <div ref={menuRef} className={s.menu} style={{ left: pos.x, top: pos.y }} role="menu">
        <button className={s.menuItem} role="menuitem" onClick={onEdit}>
          <Pencil size={14} /> 편집
        </button>
        <button className={s.menuItem} role="menuitem" onClick={() => setAction("move")}>
          <FolderInput size={14} /> 이동
        </button>
        <div className={s.separator} />
        <button className={s.danger} role="menuitem" onClick={() => setAction("delete")}>
          <Trash2 size={14} /> 삭제
        </button>
      </div>
    </>
  );
}
