import { useState, useEffect, useRef } from "react";
import { Pencil, FolderInput, Trash2 } from "lucide-react";
import { useFolderStore } from "../../store/useFolderStore";
import { FolderNameDialog } from "./FolderNameDialog";
import { DeleteDialog } from "./DeleteDialog";
import { MoveDialog } from "./MoveDialog";
import s from "./ContextMenu.module.css";

interface Props {
  folderId: string;
  x: number;
  y: number;
  onClose: () => void;
}

export function ContextMenu({ folderId, x, y, onClose }: Props) {
  const folders = useFolderStore((st) => st.folders);
  const folder = folders.find((f) => f.id === folderId);

  const [action, setAction] = useState<"rename" | "move" | "delete" | null>(null);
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

  if (!folder) return null;

  if (action === "rename") {
    return (
      <FolderNameDialog
        title="이름 변경"
        defaultValue={folder.name}
        onConfirm={(name) => {
          useFolderStore.getState().rename(folderId, name);
          onClose();
        }}
        onCancel={onClose}
      />
    );
  }

  if (action === "move") {
    return (
      <MoveDialog
        title="이동할 폴더 선택"
        disableFolderId={folderId}
        allowRoot
        onConfirm={(newParentId) => {
          if (newParentId !== folder.parentId) {
            useFolderStore.getState().move(folderId, newParentId);
          }
          onClose();
        }}
        onCancel={onClose}
      />
    );
  }

  if (action === "delete") {
    return (
      <DeleteDialog
        folderId={folderId}
        folderName={folder.name}
        onConfirm={() => {
          useFolderStore.getState().remove(folderId);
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
        <button className={s.menuItem} role="menuitem" onClick={() => setAction("rename")}>
          <Pencil size={14} /> 이름 변경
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
