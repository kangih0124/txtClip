import { getDb } from "./db";
import type { Note } from "../types";

interface NoteRow {
  id: string;
  title: string;
  title_auto: number;
  body: string;
  folder_id: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

function toNote(r: NoteRow): Note {
  return {
    id: r.id,
    title: r.title,
    titleAuto: r.title_auto === 1,
    body: r.body,
    folderId: r.folder_id,
    sortOrder: r.sort_order,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

/** 자동 제목 생성: 본문 앞 20자, 초과 시 … 추가 */
export function generateAutoTitle(body: string): string {
  const clean = body.replace(/\n/g, " ").trim();
  return clean.length > 20 ? clean.slice(0, 20) + "…" : clean;
}

/** 특정 폴더의 노트 목록 (sort_order 순) */
export async function getNotesByFolder(folderId: string): Promise<Note[]> {
  const db = await getDb();
  const rows = await db.select<NoteRow[]>(
    "SELECT * FROM notes WHERE folder_id = $1 ORDER BY sort_order",
    [folderId],
  );
  return rows.map(toNote);
}

/** 같은 폴더 안에서 다음 sort_order */
async function nextOrder(folderId: string): Promise<number> {
  const db = await getDb();
  const rows = await db.select<{ max_order: number | null }[]>(
    "SELECT MAX(sort_order) as max_order FROM notes WHERE folder_id = $1",
    [folderId],
  );
  const max = rows[0]?.max_order;
  return max != null ? max + 1 : 0;
}

/** 노트 생성 */
export async function createNote(
  id: string,
  title: string | null,
  body: string,
  folderId: string,
): Promise<Note> {
  const db = await getDb();
  const now = new Date().toISOString();
  const order = await nextOrder(folderId);
  const titleAuto = !title;
  const finalTitle = title || generateAutoTitle(body);

  await db.execute(
    "INSERT INTO notes (id, title, title_auto, body, folder_id, sort_order, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)",
    [id, finalTitle, titleAuto ? 1 : 0, body, folderId, order, now, now],
  );
  return {
    id,
    title: finalTitle,
    titleAuto,
    body,
    folderId,
    sortOrder: order,
    createdAt: now,
    updatedAt: now,
  };
}

/** 노트 수정 */
export async function updateNote(
  id: string,
  title: string | null,
  body: string,
  folderId: string,
  _prevTitleAuto: boolean,
): Promise<{ title: string; titleAuto: boolean }> {
  const db = await getDb();
  const now = new Date().toISOString();

  // 제목 로직: 사용자가 비워두면 자동, 입력하면 수동
  let titleAuto: boolean;
  let finalTitle: string;
  if (!title) {
    titleAuto = true;
    finalTitle = generateAutoTitle(body);
  } else {
    // 이전에 자동이었는데 사용자가 편집했으면 수동 전환
    titleAuto = false;
    finalTitle = title;
  }

  await db.execute(
    "UPDATE notes SET title = $1, title_auto = $2, body = $3, folder_id = $4, updated_at = $5 WHERE id = $6",
    [finalTitle, titleAuto ? 1 : 0, body, folderId, now, id],
  );
  return { title: finalTitle, titleAuto };
}

/** 노트 삭제 */
export async function deleteNote(id: string): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM notes WHERE id = $1", [id]);
}


/** 노트를 다른 폴더로 이동 (맨 끝에 추가) */
export async function moveNote(
  id: string,
  newFolderId: string,
): Promise<number> {
  const db = await getDb();
  const now = new Date().toISOString();
  const order = await nextOrder(newFolderId);
  await db.execute(
    "UPDATE notes SET folder_id = $1, sort_order = $2, updated_at = $3 WHERE id = $4",
    [newFolderId, order, now, id],
  );
  return order;
}


/** 제목+본문 검색 (LIKE, 대소문자 무시, updatedAt 내림차순) */
export async function searchNotes(keyword: string): Promise<Note[]> {
  const db = await getDb();
  // LIKE 와일드카드 문자 이스케이프
  const escaped = keyword.replace(/[%_\\]/g, "\\$&");
  const pattern = `%${escaped}%`;
  const rows = await db.select<NoteRow[]>(
    "SELECT * FROM notes WHERE title LIKE $1 ESCAPE '\\' OR body LIKE $1 ESCAPE '\\' ORDER BY updated_at DESC",
    [pattern],
  );
  return rows.map(toNote);
}


/** 노트 정렬 순서 업데이트 */
export async function updateNoteOrder(id: string, newOrder: number): Promise<void> {
  const db = await getDb();
  await db.execute("UPDATE notes SET sort_order = $1 WHERE id = $2", [newOrder, id]);
}
