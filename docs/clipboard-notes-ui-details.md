# 클립보드 노트 앱 — UI 디테일 / 비주얼 가이드 v2

> **상태**: approved
> **마지막 업데이트**: 2026-04-28
> **기준 문서**: [화면 구성 v3](./clipboard-notes-screens.md)
> **관련 문서**: [기획 문서](./clipboard-notes-spec.md) · [사용자 흐름](./clipboard-notes-flows.md) · [데이터 모델](./clipboard-notes-data-model.md) · [기술 스택](./clipboard-notes-tech-stack.md)
> **환경**: Tauri 데스크톱 앱

---

## 0. 디자인 방향

### 0.1 키워드

- **차분함 (Calm)**: 작업 중 시야를 흐트리지 않는 절제된 톤
- **명료함 (Clear)**: 텍스트 가독성 최우선. 노트 앱의 본질은 "텍스트를 빨리 읽고 복사하는 것"
- **반응성 (Responsive)**: 클릭/복사에 즉각적인 시각 피드백

### 0.2 참고 톤

VS Code, Notion, Linear 같은 생산성 앱의 미니멀한 톤을 지향합니다. 화려한 그라디언트나 대비 강한 색상은 피하고, 회색 계열을 기반으로 포인트 색상만 절제해서 사용합니다.

---

## 1. 색상 시스템

### 1.1 라이트 모드 (기본)

| 토큰 | 값 (HEX) | 용도 |
|---|---|---|
| `bg-primary` | `#FFFFFF` | 메인 영역 배경 |
| `bg-secondary` | `#F7F7F8` | 사이드바 배경 |
| `bg-elevated` | `#FFFFFF` | 모달, 팝업 배경 |
| `bg-hover` | `#F0F0F2` | 항목 호버 배경 |
| `bg-active` | `#E6E6EA` | 선택된 항목 배경 |
| `border` | `#E5E5E8` | 구분선, 입력 필드 테두리 |
| `text-primary` | `#1A1A1A` | 본문, 제목 등 주요 텍스트 |
| `text-secondary` | `#6B6B6F` | 보조 텍스트 (본문 미리보기, 폴더 경로) |
| `text-tertiary` | `#9999A0` | 가장 약한 텍스트 (placeholder, 빈 상태 안내) |
| `accent` | `#3B82F6` | 포인트 색 (선택 강조, 포커스 링) |
| `accent-hover` | `#2563EB` | 포인트 색 호버 상태 |
| `success` | `#10B981` | 복사 성공 체크 아이콘 |
| `danger` | `#EF4444` | 삭제 버튼, 위험 동작 강조 |
| `danger-hover` | `#DC2626` | 위험 버튼 호버 상태 |

### 1.2 다크 모드

| 토큰 | 값 (HEX) | 용도 |
|---|---|---|
| `bg-primary` | `#1A1A1C` | 메인 영역 배경 |
| `bg-secondary` | `#141416` | 사이드바 배경 |
| `bg-elevated` | `#242428` | 모달, 팝업 배경 |
| `bg-hover` | `#2A2A2E` | 항목 호버 배경 |
| `bg-active` | `#33333A` | 선택된 항목 배경 |
| `border` | `#2E2E33` | 구분선, 입력 필드 테두리 |
| `text-primary` | `#F0F0F2` | 본문, 제목 등 주요 텍스트 |
| `text-secondary` | `#A8A8AE` | 보조 텍스트 |
| `text-tertiary` | `#6B6B72` | 가장 약한 텍스트 |
| `accent` | `#60A5FA` | 포인트 색 |
| `accent-hover` | `#3B82F6` | 포인트 색 호버 상태 |
| `success` | `#34D399` | 복사 성공 체크 아이콘 |
| `danger` | `#F87171` | 삭제 버튼, 위험 동작 |
| `danger-hover` | `#EF4444` | 위험 버튼 호버 상태 |

### 1.3 모드 전환

- **시스템 설정 따르기**가 기본값 (`prefers-color-scheme` 매체 쿼리 활용)
- 사용자가 명시적으로 라이트/다크/시스템 중 선택할 수 있는 토글을 **설정 패널**에서 제공
- 사용자 선택은 SQLite `meta` 테이블에 저장 (`theme` 키: `"light"` | `"dark"` | `"system"`)

---

## 2. 타이포그래피

### 2.1 폰트 패밀리

```css
font-family:
  -apple-system, BlinkMacSystemFont,  /* macOS, iOS */
  "Segoe UI",                          /* Windows */
  "Pretendard", "Noto Sans KR",        /* 한국어 */
  Roboto, Helvetica, Arial,            /* fallback */
  sans-serif;
```

- 시스템 폰트 우선 → 빠른 로딩, 익숙한 느낌
- 한국어 노트가 주 사용처이므로 Pretendard / Noto Sans KR을 한글 fallback으로 명시
- 별도 웹폰트 다운로드는 v1에서 하지 않음 (성능 우선)

### 2.2 크기 / 굵기 / 줄간격

| 용도 | size | weight | line-height |
|---|---|---|---|
| 앱 로고 / 화면 제목 | 18px | 600 | 1.4 |
| 노트 제목 (목록) | 14px | 600 | 1.4 |
| 본문 미리보기 (목록) | 13px | 400 | 1.5 |
| 폴더명 (사이드바) | 14px | 500 | 1.4 |
| 폴더 경로 (검색결과) | 12px | 400 | 1.4 |
| 노트 본문 (편집창) | 14px | 400 | 1.6 |
| 버튼 라벨 | 13px | 500 | 1.4 |
| 입력 필드 | 14px | 400 | 1.5 |
| 빈 상태 / 보조 안내 | 13px | 400 | 1.5 |

---

## 3. 간격 (Spacing)

8px 그리드 기반의 간격 토큰을 사용합니다.

| 토큰 | 값 | 용도 |
|---|---|---|
| `space-1` | 4px | 아이콘과 텍스트 사이 등 매우 작은 간격 |
| `space-2` | 8px | 항목 내부의 작은 간격 |
| `space-3` | 12px | 일반 텍스트 간격 |
| `space-4` | 16px | 섹션 내부 패딩 |
| `space-5` | 24px | 섹션 사이 간격 |
| `space-6` | 32px | 큰 섹션 간격 |
| `space-7` | 48px | 화면 전체 패딩 |

### 3.1 주요 적용 예시

- 노트 항목 내부 패딩: `space-3` (12px)
- 노트 항목 사이 간격: `space-2` (8px)
- 사이드바 패딩: `space-4` (16px)
- 모달 내부 패딩: `space-5` (24px)
- 모달 섹션 사이: `space-4` (16px)

---

## 4. 모서리 반경 (Border Radius)

| 토큰 | 값 | 용도 |
|---|---|---|
| `radius-sm` | 4px | 작은 버튼, 태그 |
| `radius-md` | 6px | 입력 필드, 노트 항목 카드 |
| `radius-lg` | 8px | 모달, 팝업 메뉴 |
| `radius-full` | 9999px | 둥근 버튼, 아이콘 버튼 |

---

## 5. 그림자 (Shadow)

| 토큰 | 값 | 용도 |
|---|---|---|
| `shadow-sm` | `0 1px 2px rgba(0,0,0,0.05)` | 미세한 깊이감 (필요 시) |
| `shadow-md` | `0 4px 12px rgba(0,0,0,0.08)` | 팝업 메뉴, 컨텍스트 메뉴 |
| `shadow-lg` | `0 8px 24px rgba(0,0,0,0.12)` | 모달 다이얼로그 |

다크 모드에서는 그림자 대신 `border` 토큰의 한 단계 밝은 색을 1px 외곽선으로 사용해 경계를 표현합니다 (어두운 배경에서 그림자는 잘 안 보임).

---

## 6. 아이콘

### 6.1 라이브러리

**Lucide Icons** ([https://lucide.dev](https://lucide.dev)) 채택.

선택 이유:
- 무료 오픈소스 (ISC 라이선스)
- 일관된 스트로크 스타일, 라인 두께가 깔끔함
- React, Vue, 순수 SVG 등 다양한 환경 지원
- 아이콘 수가 충분히 많고 정기적으로 업데이트됨

### 6.2 아이콘 매핑

| 용도 | 아이콘 이름 |
|---|---|
| 앱 로고 | `clipboard-list` |
| 폴더 (닫힘) | `folder` |
| 폴더 (열림) | `folder-open` |
| 노트 | `file-text` |
| 검색 | `search` |
| 추가 | `plus` |
| 편집 | `pencil` |
| 이동 | `folder-input` |
| 삭제 | `trash-2` |
| 복사 | `copy` |
| 복사 성공 | `check` |
| 더보기 (⋯) | `more-horizontal` |
| 정렬 모드 진입 | `arrow-up-down` 또는 `list-ordered` |
| 정렬 모드 완료 | `check` |
| 드래그 핸들 | `grip-vertical` |
| 닫기 | `x` |
| 펼치기 (트리) | `chevron-right` / `chevron-down` |
| 테마 토글 | `sun` / `moon` | (설정 패널에서 사용) |
| 설정 | `settings` | (헤더 우측 ⚙ 버튼) |

### 6.3 크기

- 일반 아이콘: 16px
- 큰 아이콘 (앱 로고 등): 20px
- 작은 아이콘 (배지 등): 14px
- 스트로크 두께: `2` (Lucide 기본값)

---

## 7. 컴포넌트별 디테일

### 7.1 버튼

**기본 버튼 (Primary)**
- 배경: `accent`
- 텍스트: `#FFFFFF`
- 호버: 배경 `accent-hover`
- 패딩: `8px 16px`
- 모서리: `radius-md`
- 폰트: 13px / 500

**보조 버튼 (Secondary)**
- 배경: 투명
- 텍스트: `text-primary`
- 테두리: 1px solid `border`
- 호버: 배경 `bg-hover`
- 그 외 동일

**위험 버튼 (Danger)**
- 배경: `danger`
- 텍스트: `#FFFFFF`
- 호버: 배경 `danger-hover`
- 그 외 Primary와 동일

**텍스트/아이콘 버튼**
- 배경: 투명
- 호버: 배경 `bg-hover`
- 패딩: `6px 8px`
- 모서리: `radius-md`

### 7.2 입력 필드

- 배경: `bg-primary`
- 테두리: 1px solid `border`
- 모서리: `radius-md`
- 패딩: `8px 12px`
- 포커스: 테두리 색이 `accent`로 변경, 그림자 `0 0 0 3px {accent}/20%` 추가
- placeholder 색: `text-tertiary`

### 7.3 노트 항목 카드

```
┌──────────────────────────────────────────────┐
│  📝 분기 보고서 양식           [복사] ⋯       │
│  분기 보고서 양식입니다. 매 분기마다...        │
└──────────────────────────────────────────────┘
```

- 배경: `bg-primary`
- 모서리: `radius-md`
- 패딩: `12px 16px`
- 호버: 배경 `bg-hover`, 커서 `pointer`
- 클릭(복사 트리거 시): 짧게 `bg-active` 깜빡임 (100ms)
- 복사 성공: 우측 [복사] 버튼이 1.5초간 ✓ 체크 아이콘으로 변경, 색상은 `success`
- 항목 사이: 1px `border` 구분선 또는 `space-2` 간격 (둘 중 하나만 — 본 가이드는 **8px 간격** 채택)

### 7.4 사이드바 폴더 항목

- 패딩: `6px 12px`
- 들여쓰기: 깊이당 16px
- 호버: 배경 `bg-hover`
- 선택됨: 배경 `bg-active`, 텍스트 색 `accent`, 좌측에 2px `accent` 색 인디케이터 바
- 토글 화살표: 클릭 가능 영역 16x16px, 클릭 시 90도 회전 애니메이션 (150ms)

### 7.5 모달 다이얼로그

- 배경 오버레이: `rgba(0,0,0,0.4)` (라이트), `rgba(0,0,0,0.6)` (다크)
- 모달 박스:
  - 배경: `bg-elevated`
  - 모서리: `radius-lg`
  - 그림자: `shadow-lg`
  - 최대 너비: 480px (작은 다이얼로그) / 600px (노트 작성)
  - 등장 애니메이션: 150ms 동안 opacity 0→1, scale 0.96→1
- ESC 키 또는 오버레이 클릭 시 닫힘 (단, 변경사항 있으면 확인 다이얼로그)

### 7.6 컨텍스트 메뉴 / 팝업

- 배경: `bg-elevated`
- 모서리: `radius-md`
- 그림자: `shadow-md`
- 패딩: `4px`
- 메뉴 항목:
  - 패딩: `8px 12px`
  - 모서리: `radius-sm`
  - 호버: 배경 `bg-hover`
  - 위험 항목 (삭제): 텍스트 색 `danger`, 호버 시 배경 `danger`/10%
- 등장 애니메이션: 100ms opacity + 미세한 translateY

### 7.7 토글 / 정렬 모드 전환

- 정렬 모드 진입 시 헤더가 100ms 동안 페이드로 전환 (검색창 → "정렬 모드" 텍스트, [정렬] → [완료] 버튼)
- 각 항목 좌측에 드래그 핸들 아이콘이 100ms 동안 페이드인

---

## 8. 인터랙션 / 모션

### 8.1 트랜지션 토큰

| 토큰 | duration | easing | 용도 |
|---|---|---|---|
| `motion-fast` | 100ms | ease-out | 호버 색상 전환, 즉각적 피드백 |
| `motion-base` | 150ms | ease-out | 모달 등장, 토글 화살표 회전 |
| `motion-slow` | 250ms | ease-in-out | 화면 모드 전환 (정렬 모드 등) |

### 8.2 주요 인터랙션

- **호버**: 모든 클릭 가능 요소는 `motion-fast`로 배경/텍스트 색 전환
- **클릭(복사)**: 항목 배경이 `bg-active`로 깜빡임, 동시에 [복사] → ✓ 체크로 변경
- **체크 아이콘**: 1.5초 후 다시 [복사] 아이콘으로 자연스럽게 페이드 전환
- **드래그**: 잡은 항목은 약간 떠오른 느낌으로 `shadow-md` 추가 + opacity 0.85
- **포커스 링**: 키보드 탭 이동 시 `accent` 색 외곽선 (마우스 클릭 시에는 표시 안 함, `:focus-visible` 활용)

---

## 9. 접근성 (Accessibility)

### 9.1 키보드 지원

| 단축키 | 동작 |
|---|---|
| `Ctrl/Cmd + K` | 검색창 포커스 |
| `Ctrl/Cmd + N` | 새 노트 만들기 |
| `Ctrl/Cmd + Shift + N` | 새 폴더 만들기 |
| `Esc` | 모달, 팝업 닫기 |
| `Enter` | 폼 제출 (입력 필드에서) |
| `↑ / ↓` | 노트 목록 항목 이동 (포커스) |
| `Enter` (노트 항목 포커스 시) | 클립보드에 복사 |

### 9.2 색상 대비

- 모든 텍스트는 WCAG AA 기준 (4.5:1 이상) 대비를 만족하도록 함
- `text-tertiary`는 placeholder 등 비필수 정보에만 사용

### 9.3 ARIA / 시맨틱

- 사이드바: `<nav>` 또는 `role="navigation"`
- 노트 목록: `<ul>` / `<li>` 사용
- 모달: `role="dialog"`, `aria-modal="true"`, `aria-labelledby`로 제목 연결
- 컨텍스트 메뉴: `role="menu"`, 각 항목 `role="menuitem"`
- 복사 성공 시 `aria-live="polite"` 영역에 "복사되었습니다" 안내 (스크린 리더용)

---

## 10. 반응형 (참고)

본 v1은 **데스크톱 웹 전용**이지만, 향후 좁은 화면 대응을 위해 다음 가정을 둡니다:

- 가로 너비 1024px 이상에서 최적화 (사이드바 240px + 메인 영역)
- 가로 768~1024px: 사이드바 너비 축소 (200px)
- 가로 768px 미만: 사이드바를 토글 메뉴로 전환 (v2 이후 검토)

---

## 11. 디자인 토큰 요약 (개발자용)

CSS 변수 형태 예시:

```css
:root {
  /* color - light */
  --bg-primary: #FFFFFF;
  --bg-secondary: #F7F7F8;
  --text-primary: #1A1A1A;
  --accent: #3B82F6;
  --success: #10B981;
  --danger: #EF4444;
  /* ... 위 1.1 표 전체 */

  /* spacing */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 24px;

  /* radius */
  --radius-sm: 4px;
  --radius-md: 6px;
  --radius-lg: 8px;

  /* motion */
  --motion-fast: 100ms;
  --motion-base: 150ms;
  --motion-slow: 250ms;
}

[data-theme="dark"] {
  --bg-primary: #1A1A1C;
  --bg-secondary: #141416;
  --text-primary: #F0F0F2;
  /* ... 위 1.2 표 전체 */
}
```

---

*문서 버전: v2 — 테마 저장 위치 SQLite로 수정, 설정 진입점 명시*
