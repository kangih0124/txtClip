import { getDb } from "./db";
import type { Folder } from "../types";

/** DB 행 → Folder 변환 */
interface FolderRow {
  id: string;
  name: string;
  parent_id: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

function toFolder(r: FolderRow): Folder {
  return {
    id: r.id,
    name: r.name,
    parentId: r.parent_id,
    sortOrder: r.sort_order,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

/** 모든 폴더 조회 (sort_order 순) */
export async function getAllFolders(): Promise<Folder[]> {
  const db = await getDb();
  const rows = await db.select<FolderRow[]>(
    "SELECT * FROM folders ORDER BY sort_order",
  );
  return rows.map(toFolder);
}

/** 같은 부모 안에서 다음 sort_order 값 */
async function nextOrder(parentId: string | null): Promise<number> {
  const db = await getDb();
  const rows = await db.select<{ max_order: number | null }[]>(
    "SELECT MAX(sort_order) as max_order FROM folders WHERE parent_id IS $1",
    [parentId],
  );
  const max = rows[0]?.max_order;
  return max != null ? max + 1 : 0;
}

/** 폴더 생성 */
export async function createFolder(
  id: string,
  name: string,
  parentId: string | null,
): Promise<Folder> {
  const db = await getDb();
  const now = new Date().toISOString();
  const order = await nextOrder(parentId);
  await db.execute(
    "INSERT INTO folders (id, name, parent_id, sort_order, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6)",
    [id, name, parentId, order, now, now],
  );
  return { id, name, parentId, sortOrder: order, createdAt: now, updatedAt: now };
}

/** 폴더 이름 변경 */
export async function renameFolder(id: string, name: string): Promise<void> {
  const db = await getDb();
  const now = new Date().toISOString();
  await db.execute(
    "UPDATE folders SET name = $1, updated_at = $2 WHERE id = $3",
    [name, now, id],
  );
}

/** 폴더 삭제 (CASCADE로 하위 폴더 + 노트 함께 삭제) */
export async function deleteFolder(id: string): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM folders WHERE id = $1", [id]);
}

/** 폴더 하위 항목 수 (삭제 확인용) — 재귀 CTE */
export async function getDescendantCounts(
  id: string,
): Promise<{ folders: number; notes: number }> {
  const db = await getDb();

  // 재귀 CTE로 모든 하위 폴더 id 수집
  const folderRows = await db.select<{ cnt: number }[]>(
    `WITH RECURSIVE sub AS (
       SELECT id FROM folders WHERE parent_id = $1
       UNION ALL
       SELECT f.id FROM folders f JOIN sub s ON f.parent_id = s.id
     )
     SELECT COUNT(*) as cnt FROM sub`,
    [id],
  );

  const noteRows = await db.select<{ cnt: number }[]>(
    `WITH RECURSIVE sub AS (
       SELECT id FROM folders WHERE id = $1
       UNION ALL
       SELECT f.id FROM folders f JOIN sub s ON f.parent_id = s.id
     )
     SELECT COUNT(*) as cnt FROM notes WHERE folder_id IN (SELECT id FROM sub)`,
    [id],
  );

  return {
    folders: folderRows[0]?.cnt ?? 0,
    notes: noteRows[0]?.cnt ?? 0,
  };
}


/** 폴더 이동 (새 부모 아래 맨 끝에 추가) — 순환 참조 방지 포함 */
export async function moveFolder(
  id: string,
  newParentId: string | null,
): Promise<number> {
  // 자기 자신으로 이동 방지
  if (newParentId === id) {
    throw new Error("폴더를 자기 자신으로 이동할 수 없습니다");
  }

  // 순환 참조 방지: newParentId가 id의 하위 폴더인지 확인
  if (newParentId !== null) {
    const db = await getDb();
    const descendants = await db.select<{ id: string }[]>(
      `WITH RECURSIVE sub AS (
         SELECT id FROM folders WHERE parent_id = $1
         UNION ALL
         SELECT f.id FROM folders f JOIN sub s ON f.parent_id = s.id
       ) SELECT id FROM sub`,
      [id],
    );
    if (descendants.some((d) => d.id === newParentId)) {
      throw new Error("하위 폴더로 이동할 수 없습니다");
    }
  }

  const db = await getDb();
  const now = new Date().toISOString();
  const order = await nextOrder(newParentId);
  await db.execute(
    "UPDATE folders SET parent_id = $1, sort_order = $2, updated_at = $3 WHERE id = $4",
    [newParentId, order, now, id],
  );
  return order;
}


/** 폴더 정렬 순서 업데이트 */
export async function updateFolderOrder(id: string, newOrder: number): Promise<void> {
  const db = await getDb();
  await db.execute("UPDATE folders SET sort_order = $1 WHERE id = $2", [newOrder, id]);
}
