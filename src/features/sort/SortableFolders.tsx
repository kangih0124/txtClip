import { useMemo } from "react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Folder } from "lucide-react";
import { useFolderStore } from "../../store/useFolderStore";
import type { Folder as FolderType } from "../../types";
import s from "./SortMode.module.css";

interface Props {
  parentId: string | null;
}

export function SortableFolders({ parentId }: Props) {
  const folders = useFolderStore((st) => st.folders);
  const reorder = useFolderStore((st) => st.reorder);

  const items = useMemo(
    () =>
      folders
        .filter((f) => f.parentId === parentId)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [folders, parentId],
  );

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = items.findIndex((f) => f.id === active.id);
    const newIndex = items.findIndex((f) => f.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    // 새 order 계산
    let newOrder: number;
    if (newIndex === 0) {
      newOrder = items[0].sortOrder - 1;
    } else if (newIndex === items.length - 1) {
      newOrder = items[items.length - 1].sortOrder + 1;
    } else {
      const before = newIndex > oldIndex ? items[newIndex] : items[newIndex - 1];
      const after = newIndex > oldIndex ? items[newIndex + 1] : items[newIndex];
      newOrder = (before.sortOrder + after.sortOrder) / 2;
    }
    reorder(active.id as string, newOrder);
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={items.map((f) => f.id)} strategy={verticalListSortingStrategy}>
        {items.map((folder) => (
          <SortableFolderItem key={folder.id} folder={folder} />
        ))}
      </SortableContext>
    </DndContext>
  );
}

function SortableFolderItem({ folder }: { folder: FolderType }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: folder.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className={s.item}>
      <span className={s.handle} {...attributes} {...listeners}>
        <GripVertical size={14} />
      </span>
      <Folder size={16} />
      <span className={s.name}>{folder.name}</span>
    </div>
  );
}
