import Database from "@tauri-apps/plugin-sql";
import type { MetaKey } from "../types";

const DB_PATH = "sqlite:clipboard-notes.db";
const CURRENT_SCHEMA_VERSION = 1;

let db: Database | null = null;

/** DB 싱글턴 반환. 최초 호출 시 마이그레이션 실행. */
export async function getDb(): Promise<Database> {
  if (db) {
    // FK 제약 조건이 항상 활성화되어 있도록 보장
    await db.execute("PRAGMA foreign_keys = ON");
    return db;
  }
  db = await Database.load(DB_PATH);
  await migrate(db);
  return db;
}

/** meta 테이블에서 값 조회 */
export async function getMeta(key: MetaKey): Promise<string | null> {
  const d = await getDb();
  const rows = await d.select<{ value: string }[]>(
    "SELECT value FROM meta WHERE key = $1",
    [key],
  );
  return rows.length > 0 ? rows[0].value : null;
}

/** meta 테이블에 값 저장 (upsert) */
export async function setMeta(key: MetaKey, value: string): Promise<void> {
  const d = await getDb();
  await d.execute(
    "INSERT INTO meta (key, value) VALUES ($1, $2) ON CONFLICT(key) DO UPDATE SET value = $2",
    [key, value],
  );
}

// ── Migration ──────────────────────────────────────────────

const MIGRATION_V1 = `
CREATE TABLE IF NOT EXISTS folders (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  parent_id   TEXT,
  sort_order  REAL NOT NULL,
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL,
  FOREIGN KEY (parent_id) REFERENCES folders(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS notes (
  id          TEXT PRIMARY KEY,
  title       TEXT NOT NULL,
  title_auto  INTEGER NOT NULL DEFAULT 1,
  body        TEXT NOT NULL,
  folder_id   TEXT NOT NULL,
  sort_order  REAL NOT NULL,
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL,
  FOREIGN KEY (folder_id) REFERENCES folders(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_folders_parent ON folders(parent_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_notes_folder ON notes(folder_id, sort_order);
`;

async function migrate(d: Database): Promise<void> {
  // FK 활성화
  await d.execute("PRAGMA foreign_keys = ON");

  // meta 테이블 존재 여부 확인
  const tables = await d.select<{ name: string }[]>(
    "SELECT name FROM sqlite_master WHERE type='table' AND name='meta'",
  );

  if (tables.length === 0) {
    // 최초 실행 — 전체 스키마 생성
    await d.execute(MIGRATION_V1);
    await d.execute(
      "INSERT INTO meta (key, value) VALUES ('schema_version', $1)",
      [String(CURRENT_SCHEMA_VERSION)],
    );
    // 기본 설정값
    await d.execute(
      "INSERT INTO meta (key, value) VALUES ('theme', 'system'), ('always_on_top', 'false'), ('opacity', '1.0'), ('auto_start', 'false')",
    );
    return;
  }

  // 기존 DB — 버전 확인 후 순차 마이그레이션
  const rows = await d.select<{ value: string }[]>(
    "SELECT value FROM meta WHERE key = 'schema_version'",
  );
  const version = rows.length > 0 ? Number(rows[0].value) : 0;

  if (version < CURRENT_SCHEMA_VERSION) {
    // 향후 v2, v3 마이그레이션을 여기에 순차 추가
    await d.execute(
      "INSERT INTO meta (key, value) VALUES ('schema_version', $1) ON CONFLICT(key) DO UPDATE SET value = $1",
      [String(CURRENT_SCHEMA_VERSION)],
    );
  }
}
