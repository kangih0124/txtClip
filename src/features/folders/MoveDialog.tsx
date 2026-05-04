import { useState, useMemo } from "react";
import { ChevronRight, Folder, FolderOpen } from "lucide-react";
import { useFolderStore } from "../../store/useFolderStore";
import ds from "../folders/Dialog.module.css";
import ss from "../folders/Sidebar.module.css";

interface Props {
  title: string;
  /** 이동 대상이 폴더일 때: 자기+하위 비활성화용 */
  disableFolderId?: string;
  /** 폴더 이동 시 최상위 허용 */
  allowRoot?: boolean;
  onConfirm: (folderId: string | null) => void;
  onCancel: () => void;
}

export function MoveDialog({
  title,
  disableFolderId,
  allowRoot = false,
  onConfirm,
  onCancel,
}: Props) {
  const folders = useFolderStore((st) => st.folders);
  const [selected, setSelected] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set(folders.filter((f) => f.parentId === null).map((f) => f.id)),
  );

  // 비활성화할 폴더 id 집합 (자기 + 하위)
  const disabledIds = useMemo(() => {
    if (!disableFolderId) return new Set<string>();
    const s = new Set<string>();
    const collect = (id: string) => {
      s.add(id);
      folders.filter((f) => f.parentId === id).forEach((f) => collect(f.id));
    };
    collect(disableFolderId);
    return s;
  }, [disableFolderId, folders]);

  const toggle = (id: string) => {
    const next = new Set(expanded);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setExpanded(next);
  };

  const childrenOf = (pid: string | null) =>
    folders.filter((f) => f.parentId === pid).sort((a, b) => a.sortOrder - b.sortOrder);

  const renderItem = (folderId: string, depth: number) => {
    const folder = folders.find((f) => f.id === folderId)!;
    const children = childrenOf(folderId);
    const hasChildren = children.length > 0;
    const isExpanded = expanded.has(folderId);
    const isDisabled = disabledIds.has(folderId);
    const isSelected = selected === folderId;

    return (
      <div key={folderId}>
        <div
          className={isSelected ? ss.itemSelected : ss.item}
          style={{
            paddingLeft: `${12 + depth * 16}px`,
            opacity: isDisabled ? 0.4 : 1,
            pointerEvents: isDisabled ? "none" : undefined,
          }}
          onClick={() => !isDisabled && setSelected(folderId)}
        >
          <span
            className={!hasChildren ? ss.toggleHidden : isExpanded ? ss.toggleOpen : ss.toggle}
            onClick={(e) => {
              e.stopPropagation();
              if (hasChildren) toggle(folderId);
            }}
          >
            <ChevronRight size={14} />
          </span>
          {isExpanded && hasChildren ? <FolderOpen size={16} /> : <Folder size={16} />}
          <span className={ss.name}>{folder.name}</span>
        </div>
        {isExpanded && children.map((c) => renderItem(c.id, depth + 1))}
      </div>
    );
  };

  const roots = childrenOf(null);

  return (
    <div
      className={ds.overlay}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
      onKeyDown={(e) => e.key === "Escape" && onCancel()}
      role="dialog"
      aria-modal="true"
    >
      <div className={ds.dialog} style={{ maxHeight: "70vh", display: "flex", flexDirection: "column" }}>
        <div className={ds.dialogTitle}>{title}</div>
        <div className={ds.dialogBody} style={{ flex: 1, overflowY: "auto", minHeight: 120 }}>
          {allowRoot && (
            <div
              className={selected === null ? ss.itemSelected : ss.item}
              style={{ paddingLeft: 12, fontStyle: "italic" }}
              onClick={() => setSelected(null)}
            >
              <Folder size={16} />
              <span className={ss.name}>최상위</span>
            </div>
          )}
          {roots.map((r) => renderItem(r.id, 0))}
        </div>
        <div className={ds.dialogFooter}>
          <button className={ds.btnSecondary} onClick={onCancel}>취소</button>
          <button
            className={ds.btnPrimary}
            disabled={!allowRoot && selected === null}
            onClick={() => onConfirm(selected)}
          >
            확인
          </button>
        </div>
      </div>
    </div>
  );
}
