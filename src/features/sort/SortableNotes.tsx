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
import { GripVertical, FileText } from "lucide-react";
import { useNoteStore } from "../../store/useNoteStore";
import type { Note } from "../../types";
import s from "./SortMode.module.css";

export function SortableNotes() {
  const notes = useNoteStore((st) => st.notes);
  const reorder = useNoteStore((st) => st.reorder);

  const items = useMemo(
    () => [...notes].sort((a, b) => a.sortOrder - b.sortOrder),
    [notes],
  );

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = items.findIndex((n) => n.id === active.id);
    const newIndex = items.findIndex((n) => n.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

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
      <SortableContext items={items.map((n) => n.id)} strategy={verticalListSortingStrategy}>
        {items.map((note) => (
          <SortableNoteItem key={note.id} note={note} />
        ))}
      </SortableContext>
    </DndContext>
  );
}

function SortableNoteItem({ note }: { note: Note }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: note.id,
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
      <FileText size={14} style={{ color: "var(--text-tertiary)" }} />
      <span className={s.name}>{note.title}</span>
    </div>
  );
}
