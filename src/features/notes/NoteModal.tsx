import { useState, useRef, useEffect } from "react";
import { X } from "lucide-react";
import type { Note } from "../../types";
import { useFolderStore } from "../../store/useFolderStore";
import { useNoteStore } from "../../store/useNoteStore";
import ds from "../folders/Dialog.module.css";
import s from "./NoteModal.module.css";

interface Props {
  note?: Note;
  defaultFolderId: string;
  onClose: () => void;
}

export function NoteModal({ note, defaultFolderId, onClose }: Props) {
  const folders = useFolderStore((st) => st.folders);
  const addNote = useNoteStore((st) => st.addNote);
  const update = useNoteStore((st) => st.update);

  const [folderId, setFolderId] = useState(note?.folderId ?? defaultFolderId);
  const [title, setTitle] = useState(note ? (note.titleAuto ? "" : note.title) : "");
  const [body, setBody] = useState(note?.body ?? "");
  const [dirty, setDirty] = useState(false);

  const bodyRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    bodyRef.current?.focus();
  }, []);

  const folderValid = folders.some((f) => f.id === folderId);
  const canSave = body.trim().length >= 1 && folderValid;
  const isEdit = !!note;
  const bodyTooLarge = body.length > 100_000;

  const handleSave = async () => {
    if (!canSave) return;
    if (bodyTooLarge && !confirm("본문이 100,000자를 초과합니다. 저장할까요?")) return;
    const trimTitle = title.trim() || null;
    if (isEdit) {
      await update(note.id, trimTitle, body, folderId, note.titleAuto);
    } else {
      await addNote(trimTitle, body, folderId);
    }
    onClose();
  };

  const handleClose = () => {
    if (dirty) {
      if (!confirm("저장하지 않고 나갈까요?")) return;
    }
    onClose();
  };

  // 폴더 트리를 평면 리스트로 (들여쓰기 표시용)
  const buildOptions = (): { id: string; label: string }[] => {
    const childrenOf = (pid: string | null) =>
      folders.filter((f) => f.parentId === pid).sort((a, b) => a.sortOrder - b.sortOrder);

    const result: { id: string; label: string }[] = [];
    const walk = (parentId: string | null, depth: number) => {
      for (const f of childrenOf(parentId)) {
        result.push({ id: f.id, label: "  ".repeat(depth) + f.name });
        walk(f.id, depth + 1);
      }
    };
    walk(null, 0);
    return result;
  };

  const options = buildOptions();

  return (
    <div
      className={ds.overlay}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      onKeyDown={(e) => e.key === "Escape" && handleClose()}
      role="dialog"
      aria-modal="true"
    >
      <div className={s.dialog}>
        <div className={s.header}>
          <span className={s.headerTitle}>{isEdit ? "노트 편집" : "새 노트"}</span>
          <button className={s.closeBtn} onClick={handleClose}>
            <X size={16} />
          </button>
        </div>

        <div className={s.body}>
          {/* 저장 위치 */}
          <div className={s.field}>
            <label className={s.label}>저장 위치</label>
            <select
              className={s.select}
              value={folderId}
              onChange={(e) => {
                setFolderId(e.target.value);
                setDirty(true);
              }}
            >
              {options.map((o) => (
                <option key={o.id} value={o.id}>
                  📁 {o.label}
                </option>
              ))}
            </select>
          </div>

          {/* 제목 */}
          <div className={s.field}>
            <label className={s.label}>
              제목 (선택) <span className={s.hint}>비워두면 본문 앞 20자가 제목이 됩니다</span>
            </label>
            <input
              className={s.input}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setDirty(true);
              }}
              placeholder="제목을 입력하세요"
            />
          </div>

          {/* 본문 */}
          <div className={s.field}>
            <label className={s.label}>
              본문 *
              {bodyTooLarge && (
                <span className={s.warn}> ⚠️ {body.length.toLocaleString()}자 — 매우 큰 노트입니다</span>
              )}
            </label>
            <textarea
              ref={bodyRef}
              className={s.textarea}
              value={body}
              onChange={(e) => {
                setBody(e.target.value);
                setDirty(true);
              }}
              placeholder="클립보드에 복사할 텍스트를 입력하세요"
            />
          </div>
        </div>

        <div className={s.footer}>
          <button className={ds.btnSecondary} onClick={handleClose}>
            취소
          </button>
          <button className={ds.btnPrimary} disabled={!canSave} onClick={handleSave}>
            저장
          </button>
        </div>
      </div>
    </div>
  );
}
