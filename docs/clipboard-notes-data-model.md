# 클립보드 노트 앱 — 데이터 모델 (Data Model) v2

> **상태**: approved
> **마지막 업데이트**: 2026-04-28
> **기준 문서**: [기획 문서 v2](./clipboard-notes-spec.md) · [사용자 흐름 v4](./clipboard-notes-flows.md) · [화면 구성 v3](./clipboard-notes-screens.md)
> **관련 문서**: [UI 디테일](./clipboard-notes-ui-details.md) · [기술 스택](./clipboard-notes-tech-stack.md)

---

## 0. 결정 원칙

1. **단순함 우선**: 과한 정규화 지양
2. **확장 여지 남김**: 향후 클라우드 동기화, 백업/내보내기 추가 가능하도록 식별자/타임스탬프 포함
3. **사용자가 보는 정보와 1:1 매칭**: 화면에 보이지 않는 필드는 만들지 않음
4. **저장소**: SQLite (Tauri 앱 전용 저장소)

---

## 1. 엔티티 개요

| 엔티티 | 설명 | 관계 |
|---|---|---|
| Folder (폴더) | 노트를 분류하는 컨테이너. 다른 폴더를 자식으로 가질 수 있음 | self-referential (자기 참조, 트리 구조) |
| Note (노트) | 클립보드에 복사할 텍스트 단위 | Folder에 속함 (1:N, **필수**) |

```
Folder ──┬── (children) ──> Folder
         └── (notes) ──────> Note   (folderId 필수)
```

---

## 2. Folder (폴더)

### 2.1 필드 정의

| 필드 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `id` | string (`f-{uuid-v4}`) | ✓ | 폴더의 고유 식별자 |
| `name` | string | ✓ | 폴더 이름 (사용자 입력) |
| `parentId` | string \| null | ✓ | 부모 폴더 id. 최상위 폴더면 `null` |
| `order` | number (실수) | ✓ | 같은 부모 안에서의 정렬 순서 |
| `createdAt` | string (ISO 8601) | ✓ | 생성 시각 |
| `updatedAt` | string (ISO 8601) | ✓ | 마지막 수정 시각 (이름 변경, 이동 시 갱신) |

### 2.2 제약사항

- `id`: `f-{uuid-v4}` 형식. 한번 생성되면 변경 불가
- `name`: 1자 이상 100자 이하. 공백만으로 구성된 이름은 허용하지 않음 (trim 후 검사)
- `parentId`: 자기 자신의 id 또는 자기 하위 폴더의 id로 설정 불가 (순환 참조 방지)
- `order`: 같은 `parentId`를 가진 형제 폴더 간에서만 의미를 가짐. 작은 값일수록 위에 표시
- 같은 `parentId` 안에서 `name` 중복은 **허용**

### 2.3 예시

```json
{
  "id": "f-7a2b9c8d-1234-5678-90ab-cdef12345678",
  "name": "분기 보고",
  "parentId": "f-1111aaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
  "order": 1,
  "createdAt": "2026-04-28T10:15:30.000Z",
  "updatedAt": "2026-04-28T10:15:30.000Z"
}
```

---

## 3. Note (노트)

### 3.1 필드 정의

| 필드 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `id` | string (`n-{uuid-v4}`) | ✓ | 노트의 고유 식별자 |
| `title` | string | ✓ | 노트 제목 (사용자 입력 또는 자동 생성) |
| `titleAuto` | boolean | ✓ | `true`면 자동 생성된 제목, `false`면 사용자가 직접 입력 |
| `body` | string | ✓ | 노트 본문 (클립보드에 복사되는 실제 텍스트) |
| `folderId` | string | ✓ | 소속 폴더 id. **필수** — 모든 노트는 반드시 폴더에 속해야 함 |
| `order` | number (실수) | ✓ | 같은 폴더 안에서의 정렬 순서 |
| `createdAt` | string (ISO 8601) | ✓ | 생성 시각 |
| `updatedAt` | string (ISO 8601) | ✓ | 마지막 수정 시각 (제목/본문/폴더 변경 시 갱신) |

### 3.2 제약사항

- `id`: `n-{uuid-v4}` 형식. 한번 생성되면 변경 불가
- `title`:
  - 비어 있을 수 없음 (자동 생성으로라도 채움)
  - 최대 길이 제약은 두지 않음
- `titleAuto`:
  - 사용자가 제목을 비워서 저장 → `true`, 본문 앞 20자로 채움
  - 사용자가 직접 입력해서 저장 → `false`
  - 자동 생성된 제목을 나중에 사용자가 편집 → `false`로 전환
  - 본문이 바뀔 때 `titleAuto`가 `true`면 제목도 새 본문 앞 20자로 자동 갱신
- `body`:
  - **trim 후 1자 이상**이어야 저장 가능 (공백만으로 구성된 본문은 불허)
  - 최대 길이는 **하드 제한을 두지 않음**. 다만 **권장 한도 100,000자(약 100KB)** 안내. 한도 초과 시 저장 단계에서 경고 표시
- `folderId`:
  - **null 불허** — 반드시 존재하는 폴더의 id여야 함
  - 폴더 삭제 시 그 안의 노트도 함께 삭제 (orphan 노트는 만들지 않음)
- `order`: Folder의 `order`와 동일한 규칙

### 3.3 자동 제목 생성 규칙

`titleAuto = true`일 때 제목은 다음 규칙으로 만듭니다:

1. `body`에서 줄바꿈을 공백으로 치환
2. 앞뒤 공백 제거 (`trim`)
3. 앞 20자를 잘라 `title`로 사용
4. 본문이 20자보다 길면 끝에 `…` 추가하여 `title` 길이는 최대 21자

> **참고**: trim 후 본문이 비어 있으면 저장 자체가 차단되므로, 자동 제목이 빈 문자열이 되는 경우는 발생하지 않습니다.

**예시**

| 본문 | 자동 생성된 제목 |
|---|---|
| `"안녕하세요"` | `"안녕하세요"` |
| `"안녕하세요. 저는 홍길동입니다. 잘 부탁드립니다."` | `"안녕하세요. 저는 홍길동입니다. 잘…"` (앞 20자 + …) |
| `"  여백이 앞에 있는 텍스트"` | `"여백이 앞에 있는 텍스트"` (trim 적용) |

### 3.4 예시

```json
{
  "id": "n-abc12345-6789-def0-1234-567890abcdef",
  "title": "분기 보고서 양식입니다. 매…",
  "titleAuto": true,
  "body": "분기 보고서 양식입니다. 매 분기마다 작성하는 표준 문서이며, 다음 항목들을 포함합니다.\n\n1. 개요\n2. 주요 성과\n3. ...",
  "folderId": "f-7a2b9c8d-1234-5678-90ab-cdef12345678",
  "order": 0,
  "createdAt": "2026-04-28T10:20:00.000Z",
  "updatedAt": "2026-04-28T10:20:00.000Z"
}
```

---

## 4. 정렬 순서(`order`) 처리 방식

### 4.1 표현 방식

`order`는 **실수(double)** 를 사용합니다.

- 정수만 쓰면 항목 사이에 끼워 넣을 때마다 다른 항목들의 `order`를 모두 갱신해야 함
- 실수로 두면 두 항목 사이에 새 값을 끼워넣기 쉬움 (예: 1과 2 사이에 1.5)

### 4.2 신규 항목 추가 시

같은 부모/폴더 안의 마지막 항목 뒤에 추가:
```
new.order = (현재 형제들 중 max(order)) + 1.0
형제가 없으면 new.order = 0
```

### 4.3 드래그로 순서 변경 시 (정렬 모드)

A 항목을 B와 C 사이로 옮길 때:
```
A.order = (B.order + C.order) / 2
```
- 맨 위로 옮길 때: `A.order = (현재 첫 항목의 order) - 1`
- 맨 아래로 옮길 때: `A.order = (현재 마지막 항목의 order) + 1`

### 4.4 재정규화 (Rebalancing)

`order` 값이 너무 촘촘해져서 부동소수점 정밀도가 위태로워지면 (예: 차이가 `0.000001` 미만), 같은 부모의 모든 형제를 다시 `0, 1, 2, 3, …`으로 재정렬합니다. 이 작업은 백그라운드에서 자동 실행되며, 사용자에게 보이지 않습니다.

---

## 5. 식별자(ID) 형식

- 모든 id는 **`{entity-prefix}-{uuid-v4}`** 형식의 문자열
  - 폴더: `f-{uuid-v4}` (예: `f-7a2b9c8d-1234-5678-90ab-cdef12345678`)
  - 노트: `n-{uuid-v4}` (예: `n-abc12345-6789-def0-1234-567890abcdef`)
- prefix 뒤의 부분만 UUID v4 규칙을 따름
- prefix는 디버깅 시 유용하며, 향후 다른 엔티티가 추가되어도 충돌 없음
- 엄격한 UUID 검증기를 사용할 경우 prefix를 분리한 뒤 검증해야 함

---

## 6. 타임스탬프 형식

- 모든 시각은 **UTC 기준 ISO 8601 문자열**로 저장
- 예: `"2026-04-28T10:15:30.000Z"`
- JavaScript의 `new Date().toISOString()` 결과와 호환
- 화면 표시 시 사용자의 로컬 타임존으로 변환하여 표시

---

## 7. 저장소 구조 (SQLite)

### 7.1 테이블 스키마

```sql
CREATE TABLE folders (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  parent_id   TEXT,
  sort_order  REAL NOT NULL,
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL,
  FOREIGN KEY (parent_id) REFERENCES folders(id) ON DELETE CASCADE
);

CREATE TABLE notes (
  id          TEXT PRIMARY KEY,
  title       TEXT NOT NULL,
  title_auto  INTEGER NOT NULL DEFAULT 1,  -- boolean (0/1)
  body        TEXT NOT NULL,
  folder_id   TEXT NOT NULL,               -- null 불허
  sort_order  REAL NOT NULL,
  created_at  TEXT NOT NULL,
  updated_at  TEXT NOT NULL,
  FOREIGN KEY (folder_id) REFERENCES folders(id) ON DELETE CASCADE
);

CREATE TABLE meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- 인덱스
CREATE INDEX idx_folders_parent ON folders(parent_id, sort_order);
CREATE INDEX idx_notes_folder ON notes(folder_id, sort_order);
```

### 7.2 데이터베이스 파일 위치

Tauri의 표준 앱 데이터 디렉터리에 저장:
- Windows: `%APPDATA%\<앱이름>\clipboard-notes.db`
- macOS: `~/Library/Application Support/<앱이름>/clipboard-notes.db`
- Linux: `~/.local/share/<앱이름>/clipboard-notes.db`

### 7.3 메타데이터

`meta` 테이블에 키-값 쌍으로 저장:

| key | 예시 value | 설명 |
|---|---|---|
| `schema_version` | `"1"` | 스키마 버전 (마이그레이션용) |
| `theme` | `"system"` | 테마 설정 (light / dark / system) |
| `always_on_top` | `"false"` | 항상 위 설정 |
| `opacity` | `"1.0"` | 윈도우 불투명도 |
| `auto_start` | `"false"` | OS 자동 시작 |

---

## 8. 데이터 무결성 규칙

다음 규칙은 **앱 코드에서 강제**되어야 합니다:

1. **고아(orphan) 방지**:
   - 노트의 `folderId`는 반드시 존재하는 폴더의 id (null 불허)
   - 폴더의 `parentId`는 반드시 존재하는 폴더의 id이거나 `null`

2. **순환 참조 방지**:
   - 폴더의 `parentId`는 자기 자신이나 자기 하위 폴더 id가 될 수 없음
   - 폴더 이동 시 검사 필요

3. **연쇄 삭제(cascade delete)**:
   - 폴더 삭제 시 그 안의 모든 노트와 하위 폴더도 함께 삭제
   - 재귀적으로 처리 (SQLite `ON DELETE CASCADE`로 처리)

4. **본문 검증**:
   - 저장 전 `body.trim().length >= 1` 검사
   - 공백만으로 구성된 본문은 저장 차단

5. **제목 자동 갱신**:
   - 노트 본문 변경 시 `titleAuto === true`이면 제목 재계산

6. **타임스탬프 갱신**:
   - 어떤 필드든 변경되면 `updatedAt` 갱신
   - `createdAt`은 절대 변경하지 않음

---

## 9. 검색

### 9.1 v1 방침

별도의 검색 인덱스를 만들지 않고, SQLite `LIKE` 쿼리 또는 코드에서 단순 문자열 매칭을 사용합니다.

### 9.2 검색 알고리즘

1. 입력 키워드를 소문자로 변환 (대소문자 무시)
2. 모든 노트의 `title`과 `body`에서 키워드 포함 여부 검사
3. 둘 중 하나라도 포함하면 결과에 추가
4. 결과는 `updatedAt` 내림차순(최근 수정 우선)으로 정렬

### 9.3 향후 확장

- 노트 수가 매우 많아질 경우 SQLite FTS(Full-Text Search) 모듈 도입 검토

---

## 10. 마이그레이션 전략

1. 앱 시작 시 `meta` 테이블의 `schema_version` 확인
2. 코드의 현재 스키마 버전과 다르면 마이그레이션 함수 실행
3. 마이그레이션 함수는 `version N → N+1` 변환만 담당, 여러 버전 차이는 순차 호출
4. 마이그레이션 완료 후 `schema_version` 갱신

---

## 11. 관련 문서

- [UI 디테일](./clipboard-notes-ui-details.md) — 색상 토큰, 타이포그래피, 간격, 아이콘, 인터랙션
- [기술 스택](./clipboard-notes-tech-stack.md) — SQLite 플러그인, 빌드 환경, 의존성

---

*문서 버전: v2 — 저장소 SQLite 통일, folderId null 불허, 본문 trim 검증, ID 형식 명확화*
