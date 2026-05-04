import { useState, useCallback } from "react";
import { Copy, Check, MoreHorizontal, FileText } from "lucide-react";
import type { Note, Folder } from "../../types";
import { copyToClipboard } from "../../lib/clipboard";
import { NoteContextMenu } from "./NoteContextMenu";
import s from "./NoteList.module.css";

/** 검색 결과 전용 — 폴더 경로 표시 포함 */
interface Props {
  notes: Note[];
  folders: Folder[];
  keyword: string;
  onEdit: (note: Note) => void;
}

export function SearchResults({ notes, folders, keyword, onEdit }: Props) {
  const buildPath = (folderId: string): string => {
    const map = new Map(folders.map((f) => [f.id, f]));
    const parts: string[] = [];
    let cur: string | null = folderId;
    while (cur) {
      const f = map.get(cur);
      if (!f) break;
      parts.unshift(f.name);
      cur = f.parentId;
    }
    return parts.join(" > ");
  };

  return (
    <div>
      <div style={{ fontSize: 14, fontWeight: 600, marginBottom: "var(--space-3)", color: "var(--text-secondary)" }}>
        🔍 "{keyword}" 검색 결과 ({notes.length}개)
      </div>
      {notes.length === 0 ? (
        <div style={{ color: "var(--text-tertiary)", fontSize: 13, textAlign: "center", padding: "var(--space-7) 0" }}>
          검색 결과 없음
        </div>
      ) : (
        <div className={s.list}>
          {notes.map((note) => (
            <SearchCard key={note.id} note={note} folderPath={buildPath(note.folderId)} onEdit={onEdit} />
          ))}
        </div>
      )}
    </div>
  );
}

function SearchCard({ note, folderPath, onEdit }: { note: Note; folderPath: string; onEdit: (n: Note) => void }) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const isCopied = copiedId === note.id;

  const handleCopy = useCallback(async (e?: React.MouseEvent) => {
    e?.stopPropagation();
    const ok = await copyToClipboard(note.body);
    if (ok) {
      setCopiedId(note.id);
      setTimeout(() => setCopiedId(null), 1500);
    } else {
      alert("클립보드 복사에 실패했습니다");
    }
  }, [note.id, note.body]);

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
      <div className={isCopied ? s.cardCopied : s.card} onClick={() => handleCopy()} onContextMenu={handleContext}>
        <div className={s.cardTop}>
          <FileText size={14} style={{ flexShrink: 0, color: "var(--text-tertiary)" }} />
          <span className={s.title}>{note.title}</span>
          <div className={s.actions}>
            <button className={isCopied ? s.copiedBtn : s.copyBtn} onClick={handleCopy}>
              {isCopied ? <Check size={14} /> : <Copy size={14} />}
              {isCopied ? "" : "복사"}
            </button>
            <button className={s.moreBtn} onClick={handleMore} title="더보기">
              <MoreHorizontal size={14} />
            </button>
          </div>
        </div>
        <div style={{ fontSize: 12, color: "var(--text-tertiary)", lineHeight: 1.4 }}>📁 {folderPath}</div>
        <div className={s.preview}>{note.body}</div>
      </div>
      {menu && (
        <NoteContextMenu note={note} x={menu.x} y={menu.y} onClose={() => setMenu(null)} onEdit={() => { setMenu(null); onEdit(note); }} />
      )}
    </>
  );
}
