import { useState, useCallback } from "react";
import { Copy, Check, MoreHorizontal, FileText } from "lucide-react";
import type { Note } from "../../types";
import { copyToClipboard } from "../../lib/clipboard";
import { NoteContextMenu } from "./NoteContextMenu";
import s from "./NoteList.module.css";

interface Props {
  notes: Note[];
  onEdit: (note: Note) => void;
}

export function NoteList({ notes, onEdit }: Props) {
  return (
    <div className={s.list}>
      {notes.map((note) => (
        <NoteCard key={note.id} note={note} onEdit={onEdit} />
      ))}
    </div>
  );
}

function NoteCard({ note, onEdit }: { note: Note; onEdit: (n: Note) => void }) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const isCopied = copiedId === note.id;

  const handleCopy = useCallback(
    async (e?: React.MouseEvent) => {
      e?.stopPropagation();
      const ok = await copyToClipboard(note.body);
      if (ok) {
        setCopiedId(note.id);
        setTimeout(() => setCopiedId(null), 1500);
      } else {
        alert("클립보드 복사에 실패했습니다");
      }
    },
    [note.id, note.body],
  );

  const handleContext = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setMenu({ x: e.clientX, y: e.clientY });
  };

  const handleMore = (e: React.MouseEvent) => {
    e.stopPropagation();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setMenu({ x: rect.right, y: rect.bottom });
  };

  return (
    <>
      <div
        className={isCopied ? s.cardCopied : s.card}
        onClick={() => handleCopy()}
        onContextMenu={handleContext}
      >
        <div className={s.cardTop}>
          <FileText size={14} style={{ flexShrink: 0, color: "var(--text-tertiary)" }} />
          <span className={s.title}>{note.title}</span>
          <div className={s.actions}>
            <button
              className={isCopied ? s.copiedBtn : s.copyBtn}
              onClick={handleCopy}
            >
              {isCopied ? <Check size={14} /> : <Copy size={14} />}
              {isCopied ? "" : "복사"}
            </button>
            <button className={s.moreBtn} onClick={handleMore} title="더보기">
              <MoreHorizontal size={14} />
            </button>
          </div>
        </div>
        <div className={s.preview}>{note.body}</div>
      </div>

      {menu && (
        <NoteContextMenu
          note={note}
          x={menu.x}
          y={menu.y}
          onClose={() => setMenu(null)}
          onEdit={() => {
            setMenu(null);
            onEdit(note);
          }}
        />
      )}
    </>
  );
}
