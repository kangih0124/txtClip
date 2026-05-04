import { useEffect, useState, useCallback, useRef } from "react";
import { ClipboardList, Plus, Settings, Search, X, ArrowUpDown, Check, Minus, Square } from "lucide-react";
import { useFolderStore } from "./store/useFolderStore";
import { useNoteStore } from "./store/useNoteStore";
import { Sidebar } from "./features/folders/Sidebar";
import { NoteList } from "./features/notes/NoteList";
import { NoteModal } from "./features/notes/NoteModal";
import { SearchResults } from "./features/notes/SearchResults";
import { SortableFolders } from "./features/sort/SortableFolders";
import { SortableNotes } from "./features/sort/SortableNotes";
import { SettingsPanel } from "./features/settings/SettingsPanel";
import { searchNotes } from "./lib/notes";
import { getMeta } from "./lib/db";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { registerGlobalShortcut } from "./lib/shortcut";
import type { Note } from "./types";
import s from "./App.module.css";

function App() {
  const loadFolders = useFolderStore((st) => st.load);
  const selectedId = useFolderStore((st) => st.selectedId);
  const folders = useFolderStore((st) => st.folders);

  const notes = useNoteStore((st) => st.notes);
  const loadByFolder = useNoteStore((st) => st.loadByFolder);
  const clearNotes = useNoteStore((st) => st.clear);

  const [modal, setModal] = useState<{ note?: Note } | null>(null);
  const [sortMode, setSortMode] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  // 검색
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Note[] | null>(null);
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadFolders();
  }, [loadFolders]);

  // 앱 시작 시 저장된 설정 복원
  useEffect(() => {
    (async () => {
      try {
        const theme = await getMeta("theme");
        if (theme && theme !== "system") {
          document.documentElement.setAttribute("data-theme", theme);
        }
        const aot = await getMeta("always_on_top");
        if (aot === "true") getCurrentWindow().setAlwaysOnTop(true);
        const op = await getMeta("opacity");
        if (op) document.documentElement.style.opacity = op;
      } catch (err) {
        console.error("설정 복원 실패:", err);
      }
      registerGlobalShortcut().catch((err) => {
        console.warn("전역 단축키 등록 실패:", err);
      });
    })();
  }, []);

  useEffect(() => {
    if (selectedId) loadByFolder(selectedId);
    else clearNotes();
  }, [selectedId, loadByFolder, clearNotes]);

  const handleSearch = useCallback((q: string) => {
    setSearchQuery(q);
    clearTimeout(searchTimer.current);
    if (!q.trim()) {
      setSearchResults(null);
      return;
    }
    searchTimer.current = setTimeout(async () => {
      const results = await searchNotes(q.trim());
      setSearchResults(results);
    }, 200);
  }, []);

  const clearSearch = () => {
    setSearchQuery("");
    setSearchResults(null);
  };

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const buildPath = (id: string | null): string => {
    if (!id) return "";
    const map = new Map(folders.map((f) => [f.id, f]));
    const parts: string[] = [];
    let cur = id;
    while (cur) {
      const f = map.get(cur);
      if (!f) break;
      parts.unshift(f.name);
      cur = f.parentId!;
    }
    return parts.join(" > ");
  };

  const selectedPath = buildPath(selectedId);
  const hasNoFolders = folders.length === 0;
  const isSearching = searchResults !== null;

  const [isMaximized, setIsMaximized] = useState(false);

  // 최대화 상태 추적
  useEffect(() => {
    const win = getCurrentWindow();
    win.isMaximized().then(setIsMaximized);
    const unlisten = win.onResized(async () => {
      setIsMaximized(await win.isMaximized());
    });
    return () => { unlisten.then((fn) => fn()); };
  }, []);

  const handleMinimize = () => getCurrentWindow().minimize();
  const handleToggleMaximize = () => getCurrentWindow().toggleMaximize();
  const handleClose = () => getCurrentWindow().close();

  return (
    <div className={s.layout}>
      {/* 커스텀 타이틀바 */}
      <header
        className={s.header}
        onMouseDown={(e) => {
          // 버튼/입력 위가 아닌 빈 영역 더블클릭 → 최대화 토글
          if ((e.target as HTMLElement).closest("button, input, select")) return;
          if (e.detail === 2) {
            handleToggleMaximize();
            return;
          }
          getCurrentWindow().startDragging();
        }}
      >
        {sortMode ? (
          <>
            <div className={s.logo}>정렬 모드</div>
            <div className={s.headerSpacer} />
            <button className={s.textBtn} onClick={() => setSortMode(false)}>
              <Check size={14} />
              완료
            </button>
          </>
        ) : (
          <>
            <div className={s.logo}>
              <ClipboardList size={20} />
              <span>클립보드 노트</span>
            </div>
            <div className={s.headerSpacer} />
            <div className={s.searchBox}>
              <Search size={14} className={s.searchIcon} />
              <input
                ref={searchInputRef}
                className={s.searchInput}
                placeholder="검색... (Ctrl+K)"
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
              />
              {searchQuery && (
                <button className={s.searchClear} onClick={clearSearch}>
                  <X size={14} />
                </button>
              )}
            </div>
            <button
              className={s.iconBtn}
              title="정렬"
              onClick={() => {
                clearSearch();
                setSortMode(true);
              }}
              disabled={isSearching}
            >
              <ArrowUpDown size={16} />
            </button>
            <button className={s.iconBtn} title="설정" onClick={() => setShowSettings(true)}>
              <Settings size={16} />
            </button>
          </>
        )}

        {/* 윈도우 컨트롤 */}
        <div className={s.windowControls}>
          <button className={s.winBtn} onClick={handleMinimize} title="최소화">
            <Minus size={14} />
          </button>
          <button className={s.winBtn} onClick={handleToggleMaximize} title={isMaximized ? "이전 크기" : "최대화"}>
            {isMaximized ? (
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                <rect x="3.5" y="5" width="7" height="6" rx="1" />
                <path d="M5.5 5V4a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H10" />
              </svg>
            ) : (
              <Square size={12} />
            )}
          </button>
          <button className={`${s.winBtn} ${s.winBtnClose}`} onClick={handleClose} title="닫기">
            <X size={14} />
          </button>
        </div>
      </header>

      {/* 바디 */}
      <div className={s.body}>
        {sortMode ? (
          /* 정렬 모드: 사이드바에 폴더 정렬 */
          <aside className={s.sortSidebar}>
            <SortableFolders parentId={selectedId ? (folders.find((f) => f.id === selectedId)?.parentId ?? null) : null} />
          </aside>
        ) : (
          <Sidebar />
        )}

        <main className={s.main}>
          {sortMode ? (
            /* 정렬 모드: 노트 정렬 */
            selectedId ? (
              <>
                <div className={s.mainHeader}>
                  <span className={s.mainHeaderPath}>📁 {selectedPath}</span>
                </div>
                {notes.length === 0 ? (
                  <div className={s.mainContentEmpty}>
                    <div className={s.emptyState}>노트가 없습니다</div>
                  </div>
                ) : (
                  <div className={s.mainContent}>
                    <SortableNotes />
                  </div>
                )}
              </>
            ) : (
              <div className={s.mainContentEmpty}>
                <div className={s.emptyState}>폴더를 선택한 후 정렬 모드를 사용하세요</div>
              </div>
            )
          ) : isSearching ? (
            <div className={s.mainContent}>
              <SearchResults
                notes={searchResults}
                folders={folders}
                keyword={searchQuery}
                onEdit={(note) => setModal({ note })}
              />
            </div>
          ) : selectedId ? (
            <>
              <div className={s.mainHeader}>
                <span className={s.mainHeaderPath}>📁 {selectedPath}</span>
                <div className={s.headerSpacer} />
                <button className={s.textBtn} onClick={() => setModal({})}>
                  <Plus size={14} />
                  노트
                </button>
              </div>
              {notes.length === 0 ? (
                <div className={s.mainContentEmpty}>
                  <div className={s.emptyState}>
                    비어 있습니다. [+ 노트] 버튼으로 추가하세요
                  </div>
                </div>
              ) : (
                <div className={s.mainContent}>
                  <NoteList notes={notes} onEdit={(note) => setModal({ note })} />
                </div>
              )}
            </>
          ) : (
            <div className={s.mainContentEmpty}>
              <div className={s.emptyState}>
                {hasNoFolders ? "폴더를 먼저 만들어 주세요" : "좌측에서 폴더를 선택하세요"}
              </div>
            </div>
          )}
        </main>
      </div>

      {modal && selectedId && (
        <NoteModal
          note={modal.note}
          defaultFolderId={modal.note?.folderId ?? selectedId}
          onClose={() => setModal(null)}
        />
      )}

      {showSettings && <SettingsPanel onClose={() => setShowSettings(false)} />}
    </div>
  );
}

export default App;
