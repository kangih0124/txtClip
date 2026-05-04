/** 폴더 엔티티 — id 형식: f-{uuid} */
export interface Folder {
  id: string;
  name: string;
  parentId: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

/** 노트 엔티티 — id 형식: n-{uuid} */
export interface Note {
  id: string;
  title: string;
  titleAuto: boolean;
  body: string;
  folderId: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

/** meta 테이블 키 */
export type MetaKey =
  | "schema_version"
  | "theme"
  | "always_on_top"
  | "opacity"
  | "auto_start";

export type Theme = "light" | "dark" | "system";
