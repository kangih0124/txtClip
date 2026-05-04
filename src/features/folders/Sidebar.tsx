import { useState, useCallback } from "react";
import {
  Plus,
  ChevronRight,
  Folder,
  FolderOpen,
  MoreHorizontal,
} from "lucide-react";
import { useFolderStore } from "../../store/useFolderStore";
import type { Folder as FolderType } from "../../types";
import { FolderNameDialog } from "./FolderNameDialog";
import { ContextMenu } from "./ContextMenu";
import s from "./Sidebar.module.css";

/* ── 트리 아이템 ─────────────────────────────── */

interface TreeItemProps {
  folder: FolderType;
  depth: number;
  children: FolderType[];
  allFolders: FolderType[];
}

function TreeItem({ folder, depth, children, allFolders }: TreeItemProps) {
  const selectedId = useFolderStore((st) => st.selectedId);
  const expandedIds = useFolderStore((st) => st.expandedIds);
  const select = useFolderStore((st) => st.select);
  const toggle = useFolderStore((st) => st.toggle);

  const isSelected = selectedId === folder.id;
  const isExpanded = expandedIds.has(folder.id);
  const hasChildren = children.length > 0;

  // 컨텍스트 메뉴
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);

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
        className={isSelected ? s.itemSelected : s.item}
        style={{ paddingLeft: `${12 + depth * 16}px` }}
        onClick={(e) => { e.stopPropagation(); select(isSelected ? null : folder.id); }}
        onContextMenu={handleContext}
        role="treeitem"
        tabIndex={0}
        aria-selected={isSelected}
        aria-expanded={hasChildren ? isExpanded : undefined}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            select(isSelected ? null : folder.id);
          }
        }}
      >
        {/* 토글 */}
        <span
          className={
            !hasChildren ? s.toggleHidden : isExpanded ? s.toggleOpen : s.toggle
          }
          onClick={(e) => {
            e.stopPropagation();
            if (hasChildren) toggle(folder.id);
          }}
        >
          <ChevronRight size={14} />
        </span>

        {/* 아이콘 */}
        {isExpanded && hasChildren ? (
          <FolderOpen size={16} />
        ) : (
          <Folder size={16} />
        )}

        {/* 이름 */}
        <span className={s.name}>{folder.name}</span>

        {/* ⋯ */}
        <button className={s.moreBtn} onClick={handleMore} title="더보기">
          <MoreHorizontal size={14} />
        </button>
      </div>

      {/* 컨텍스트 메뉴 */}
      {menu && (
        <ContextMenu
          folderId={folder.id}
          x={menu.x}
          y={menu.y}
          onClose={() => setMenu(null)}
        />
      )}

      {/* 자식 재귀 */}
      {isExpanded &&
        children.map((child) => (
          <TreeItem
            key={child.id}
            folder={child}
            depth={depth + 1}
            children={allFolders.filter((f) => f.parentId === child.id)}
            allFolders={allFolders}
          />
        ))}
    </>
  );
}

/* ── 사이드바 ────────────────────────────────── */

export function Sidebar() {
  const folders = useFolderStore((st) => st.folders);
  const selectedId = useFolderStore((st) => st.selectedId);
  const [showCreate, setShowCreate] = useState(false);

  const roots = folders
    .filter((f) => f.parentId === null)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const getChildren = useCallback(
    (parentId: string) =>
      folders
        .filter((f) => f.parentId === parentId)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [folders],
  );

  return (
    <aside className={s.sidebar}>
      <div className={s.header}>
        <button className={s.addBtn} onClick={() => setShowCreate(true)}>
          <Plus size={14} />
          폴더
        </button>
      </div>

      <div className={s.tree} role="tree" onClick={() => useFolderStore.getState().select(null)}>
        {roots.length === 0 ? (
          <div className={s.empty}>
            폴더가 없습니다.
            <br />
            [+ 폴더] 버튼으로 추가하세요
          </div>
        ) : (
          roots.map((folder) => (
            <TreeItem
              key={folder.id}
              folder={folder}
              depth={0}
              children={getChildren(folder.id)}
              allFolders={folders}
            />
          ))
        )}
      </div>

      {/* 폴더 생성 다이얼로그 */}
      {showCreate && (
        <FolderNameDialog
          title="새 폴더"
          onConfirm={(name) => {
            useFolderStore.getState().addFolder(name, selectedId);
            setShowCreate(false);
          }}
          onCancel={() => setShowCreate(false)}
        />
      )}
    </aside>
  );
}
