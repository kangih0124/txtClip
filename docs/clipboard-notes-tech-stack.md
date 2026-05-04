# 클립보드 노트 앱 — 기술 스택 / 구현 환경 v3

> **상태**: approved
> **마지막 업데이트**: 2026-04-28
> **기준 문서**: [기획 v2](./clipboard-notes-spec.md) · [흐름 v4](./clipboard-notes-flows.md) · [화면 v3](./clipboard-notes-screens.md) · [데이터 모델 v2](./clipboard-notes-data-model.md) · [UI 디테일 v2](./clipboard-notes-ui-details.md)

---

## 0. 결정 요약

| 항목 | 결정 |
|---|---|
| 앱 형태 | **Tauri 데스크톱 앱** (Windows / macOS / Linux) |
| 프론트엔드 프레임워크 | **React** |
| 데이터 저장소 | **SQLite** (Tauri SQL 플러그인) |
| 윈도우 기능 | **항상 위(Always-on-Top)**, **불투명도 조절** |
| OS 통합 | **전역 단축키**, **자동 시작** |
| 시스템 트레이 | ❌ **v1 제외** (v2 이후 검토) |
| 클립보드 모니터링 | ❌ 사용 안 함 (사용자가 만든 노트 복사만 지원) |

---

## 1. 앱 형태: Tauri

### 1.1 선택 이유

- **데스크톱 네이티브 앱** — "노트를 작업 화면 옆에 띄워두고 빠르게 복사"하는 핵심 사용 시나리오에 적합
- **가벼움** — Electron 대비 빌드 결과물이 작고, 메모리 사용량이 적음 (OS의 기본 웹뷰를 활용하기 때문)
- **OS 네이티브 기능 접근** — 항상 위, 불투명도, 전역 단축키, 자동 시작 등 모두 지원
- **Rust 백엔드** — 안전성·성능 우수. 단, 본 앱은 백엔드 로직이 거의 없어 Rust 코드는 최소화 가능

### 1.2 지원 OS

- **Windows 10/11**
- **macOS 11 (Big Sur) 이상**
- **Linux** (주요 배포판, X11/Wayland)

### 1.3 Tauri 버전

- **Tauri 2.x** 사용 (최신 안정 버전)
- v1과 비교해 플러그인 시스템·모바일 지원 등이 개선됨

---

## 2. 프론트엔드: React

### 2.1 선택 이유

- 생태계가 가장 풍부, 라이브러리/예제가 많아 개발 속도 빠름
- 본 앱에서 사용하기로 한 **Lucide 아이콘**, **드래그 앤 드롭 라이브러리** 등이 모두 React에 잘 호환됨
- Tauri와의 통합 가이드/예제도 React 기반이 많음

### 2.2 빌드 도구

- **Vite** 채택
  - 빠른 개발 서버, HMR(Hot Module Replacement)
  - Tauri 공식 템플릿이 Vite 기반
- 설정: TypeScript 기본 활성화

### 2.3 언어

- **TypeScript** 사용
  - 데이터 모델(Folder, Note)의 타입 안정성 확보
  - 런타임 오류 줄이기 위함

### 2.4 핵심 라이브러리

| 용도 | 라이브러리 | 비고 |
|---|---|---|
| UI 프레임워크 | `react`, `react-dom` | v18+ |
| 라우팅 | (불필요) | 단일 화면 SPA, 모달은 상태로 처리 |
| 상태 관리 | `zustand` 또는 React Context | 데이터가 단순해서 Redux는 오버스펙 |
| 아이콘 | `lucide-react` | UI 디테일 문서에서 결정됨 |
| 드래그 앤 드롭 | `@dnd-kit/core`, `@dnd-kit/sortable` | 정렬 모드의 드래그용. 접근성 우수 |
| 스타일링 | **CSS Modules** + CSS 변수 | UI 디테일 문서의 토큰을 CSS 변수로 정의 |

> Tailwind 등 다른 스타일 옵션도 가능하지만, 이미 디자인 토큰을 명확히 정의했으므로 CSS Modules + CSS 변수 조합이 가장 단순·명확.

### 2.5 폴더 구조 (예상)

```
src/
├── components/        # 재사용 가능한 UI 컴포넌트
│   ├── Sidebar/
│   ├── NoteList/
│   ├── NoteEditor/
│   ├── ContextMenu/
│   ├── Modal/
│   └── ...
├── features/          # 기능 단위 묶음
│   ├── folders/       # 폴더 관련 로직
│   ├── notes/         # 노트 관련 로직
│   └── search/
├── store/             # 전역 상태 (zustand)
├── lib/               # 유틸리티
│   ├── db.ts          # SQLite 접근 추상화
│   ├── clipboard.ts   # 클립보드 복사 함수
│   └── ...
├── styles/            # 전역 CSS, 디자인 토큰
│   └── tokens.css
├── types/             # TypeScript 타입 정의
└── App.tsx
```

---

## 3. 데이터 저장: SQLite

### 3.1 선택 이유

- 데이터가 트리 구조(폴더 중첩)이고, 검색·정렬이 필요해 관계형 모델이 잘 맞음
- 향후 노트 수가 많아져도 성능 안정적
- 사용자 디스크에 단일 파일로 저장되어 백업/이동이 쉬움
- Tauri 공식 SQL 플러그인(`tauri-plugin-sql`)으로 간단히 사용 가능

### 3.2 사용 플러그인

- **`tauri-plugin-sql`** (Tauri 공식 플러그인)
- 드라이버: SQLite

### 3.3 데이터베이스 파일 위치

- Tauri의 표준 앱 데이터 디렉터리에 저장
  - Windows: `%APPDATA%\<앱이름>\clipboard-notes.db`
  - macOS: `~/Library/Application Support/<앱이름>/clipboard-notes.db`
  - Linux: `~/.local/share/<앱이름>/clipboard-notes.db`

### 3.4 테이블 스키마

데이터 모델 v2를 SQL로 매핑:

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
  folder_id   TEXT NOT NULL,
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

### 3.5 마이그레이션

- `meta` 테이블에 `schema_version` 키로 버전 관리
- 앱 시작 시 현재 버전 확인 → 코드의 최신 버전과 차이가 있으면 순차적으로 마이그레이션 실행
- 데이터 모델 v1은 `schema_version = 1`로 시작

### 3.6 검색

- v1 방침대로 단순 SQL `LIKE` 또는 코드에서 `String.includes()` 사용
- 노트 수가 매우 많아질 경우 SQLite의 FTS(Full-Text Search) 모듈 도입 검토

---

## 4. 윈도우 기능

### 4.1 항상 위 (Always-on-Top)

- 설정 모달에 **"항상 위" 토글** 제공
- 토글 변경 시 `WebviewWindow.setAlwaysOnTop(true|false)` 호출
- 사용자 선호값을 SQLite `meta` 테이블에 저장 → 다음 실행 시 복원

### 4.2 불투명도 조절

- 설정 모달에 **슬라이더(0.5 ~ 1.0)** 노출
- 0.5 미만으로는 못 내리도록 제한 (글자가 안 보일 정도면 무용지물)
- 윈도우 자체 opacity 조절 → 뒷화면이 비치는 효과
- 구현: Tauri 명령으로 OS 네이티브 API 호출
  - Windows: `SetLayeredWindowAttributes`
  - macOS: `NSWindow.alphaValue`
  - Linux: 컴포지터 의존
- 사용자 선호값을 SQLite `meta` 테이블에 저장

### 4.3 윈도우 초기 설정 (`tauri.conf.json` 발췌)

```json
{
  "windows": [{
    "title": "클립보드 노트",
    "width": 900,
    "height": 600,
    "minWidth": 600,
    "minHeight": 400,
    "resizable": true,
    "decorations": true,
    "transparent": true,
    "alwaysOnTop": false
  }]
}
```

- `transparent: true` — 불투명도 조절 위해 필요
- 초기 알림: 첫 실행 시 [⚙ 설정] 버튼 위치 안내 툴팁 표시 권장

---

## 5. OS 통합

### 5.1 전역 단축키

`tauri-plugin-global-shortcut` 플러그인 사용. 다음 단축키를 제공합니다:

| 단축키 (기본값) | 동작 |
|---|---|
| `Ctrl/Cmd + Shift + V` | 앱 창을 최상단으로 가져오기 (또는 숨김 ↔ 표시 토글) |

- v1에서는 위 1개만 기본 제공 (최소 가치 검증)
- 향후 확장 가능 항목:
  - "마지막으로 복사한 노트 다시 복사"
  - "특정 폴더 열기"
- 단축키는 사용자 설정에서 변경 가능하도록 설계 (단, v1 UI는 고정값으로 시작 — 변경 UI는 v2)

### 5.2 자동 시작

`tauri-plugin-autostart` 플러그인 사용.

- 설정 모달에 "OS 부팅 시 자동 실행" 토글 노출
- 기본값: **꺼짐** (사용자가 의도적으로 켜야 함, 사생활 존중)
- v1에서는 **자동 시작 등록/해제만 제공**
- **숨김 상태로 시작** 옵션은 시스템 트레이와 함께 v2 이후 검토

### 5.3 시스템 트레이

- **v1 범위에서는 제외**
- 이유:
  - 현재 화면/흐름 문서가 설정 모달 중심으로 정리되어 있음
  - 트레이 메뉴, 숨김 시작, 종료 동선까지 상세 계약을 아직 문서화하지 않음
- 향후 자동 시작과 숨김 시작 조합이 필요해지면 v2 이후 다시 검토

---

## 6. 클립보드 복사

- 브라우저 표준 `navigator.clipboard.writeText()` API 사용
- Tauri 환경에서도 정상 동작
- 권한 거부 등 예외 발생 시 토스트로 오류 안내
- (Tauri의 `tauri-plugin-clipboard-manager`도 있지만, 단순 쓰기에는 표준 API로 충분)

---

## 7. 빌드 / 배포

### 7.1 개발 환경

- Node.js 20+ (LTS)
- Rust 1.77+ (Tauri 2.x 요구사항)
- 패키지 매니저: `pnpm` 권장 (속도/디스크 효율)

### 7.2 빌드 산출물

- Windows: `.msi` 인스톨러 또는 `.exe`
- macOS: `.dmg` 또는 `.app` 번들 (코드 서명 필요)
- Linux: `.deb` / `.rpm` / `.AppImage`

### 7.3 코드 서명

- v1 초기에는 **자체 서명 없이** 배포 (사용자가 "검증되지 않은 앱" 경고를 수락하고 실행)
- 정식 배포 시 코드 서명 인증서 검토:
  - Windows: EV 코드 서명 인증서 (연 수십만 원)
  - macOS: Apple Developer Program (연 $99) + 공증(notarization)

### 7.4 자동 업데이트

- v1 범위에서는 **제외**
- 향후 Tauri의 updater 플러그인으로 추가 가능

---

## 8. 테스트 / 품질

### 8.1 v1 테스트 범위

- 단위 테스트는 **데이터 계층(SQLite 접근, 정렬 순서 계산)** 에 집중
  - 도구: Vitest
- E2E 테스트는 v1에서 도입하지 않음 (Tauri의 E2E 도구 성숙도 고려)

### 8.2 수동 QA 체크리스트 (별도 문서로 발전 가능)

- 폴더 CRUD, 중첩, 이동, 삭제 시 연쇄 동작
- 노트 CRUD, 자동 제목 생성
- 정렬 모드 진입/종료, 드래그 정확성
- 검색 (한글, 영문, 특수문자)
- 항상 위, 불투명도, 전역 단축키, 자동 시작
- 다크/라이트 모드 전환
- 데이터 영속성 (앱 재시작 후 데이터 유지)

---

## 9. v1에서 의도적으로 제외된 항목

| 항목 | 사유 / 향후 검토 |
|---|---|
| 클립보드 모니터링 | 기획 단계에서 제외 결정 |
| 자동 업데이트 | v1 이후 Tauri updater 플러그인으로 추가 |
| 코드 서명 / 공증 | 초기 배포는 미서명, 정식 배포 시 검토 |
| 클라우드 동기화 | 기존 기획에서 제외 결정 |
| 데이터 내보내기/가져오기 | SQLite 파일 자체로 백업·이전 가능. UI는 v2 검토 |
| 모바일 지원 | Tauri 2.x로 가능하지만 본 앱은 데스크톱 우선 |
| 단축키 사용자 정의 UI | v1은 고정, v2에서 검토 |
| 시스템 트레이 / 숨김 시작 | 화면/흐름 문서 미정. v2 이후 검토 |

---

## 10. 의존성 요약 (예상)

```json
{
  "dependencies": {
    "react": "^18",
    "react-dom": "^18",
    "@tauri-apps/api": "^2",
    "@tauri-apps/plugin-sql": "^2",
    "@tauri-apps/plugin-global-shortcut": "^2",
    "@tauri-apps/plugin-autostart": "^2",
    "lucide-react": "latest",
    "@dnd-kit/core": "^6",
    "@dnd-kit/sortable": "^7",
    "zustand": "^4"
  },
  "devDependencies": {
    "@tauri-apps/cli": "^2",
    "@vitejs/plugin-react": "^4",
    "typescript": "^5",
    "vite": "^5",
    "vitest": "^1"
  }
}
```

---

## 11. 다음 단계

기술 스택 결정으로 기획 단계는 완료되었습니다. 다음으로 진행할 수 있는 작업:

1. **프로젝트 초기화** — Tauri + React + TypeScript 템플릿 생성
2. **개발 우선순위 정의** — 어떤 기능부터 만들지 마일스톤 설정
3. **개발 환경 셋업 가이드** 작성

---

*문서 버전: v3 — 설정 모달 기준으로 윈도우 기능 정리, 자동 시작/트레이 범위 재정리*
