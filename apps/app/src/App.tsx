import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { capoConflict, createSongSource, parseChordPro, resolveCapoConflict, updateMetadata as applyMetadata, type CapoConflict } from "@tabforge/core/chordpro";
import { MAX_CAPO, MIN_CAPO, capoLabel } from "@tabforge/core/capo";
import { ALL_KEYS, soundingKey } from "@tabforge/core/transpose";
import { findVoicings } from "@tabforge/core/chords";
import type { Instrument, SongMetadata, SongRecord, SongViewState } from "@tabforge/core/types";
import { SAMPLE_SONGS } from "./data/sample";
import { isMobileRuntime, libraryStorage } from "./services/storage";
import { indexSongs, preferencesRepository } from "./services/repository";
import { CodeEditor } from "./components/CodeEditor";
import { VisualEditor } from "./components/VisualEditor";
import { ScoreRenderer } from "./components/ScoreRenderer";
import { ChordDiagram } from "./components/ChordDiagram";
import { ViewerToolbar } from "./components/ViewerToolbar";
import { usePinchZoom } from "./hooks/usePinchZoom";
import { asConflictCopy, asOriginal, conflictLabel, conflictOriginId, dedupeSongIds, reconcile } from "@tabforge/core/sync";
import "./App.css";

type Workspace = "library" | "viewer" | "editor";
type EditorMode = "source" | "visual";
type Theme = "light" | "eink" | "dark";

// Toggle order and labels; the button shows the current theme.
const THEMES: Record<Theme, { next: Theme; icon: string; label: string; color: string }> = {
  light: { next: "eink", icon: "☀", label: "淺色模式", color: "#ede7dc" },
  eink: { next: "dark", icon: "E", label: "電子紙模式", color: "#ffffff" },
  dark: { next: "light", icon: "☾", label: "深色模式", color: "#0e0c0a" },
};

const COMMON_CHORDS = ["C", "Cm", "C7", "D", "Dm", "D7", "E", "Em", "E7", "F", "Fm", "G", "G7", "A", "Am", "A7", "Bm", "Bm7", "Em7"];

function App() {
  const [songs, setSongs] = useState<SongRecord[]>(() => loadLocalSongs());
  const [selectedId, setSelectedId] = useState(songs[0]?.id ?? "");
  const [workspace, setWorkspace] = useState<Workspace>("viewer");
  const [editorMode, setEditorMode] = useState<EditorMode>("source");
  const [query, setQuery] = useState("");
  const [tagFilter, setTagFilter] = useState("");
  const [sort, setSort] = useState("recent");
  const [theme, setTheme] = useState<Theme>(() => { const stored = localStorage.getItem("guitar-score.theme"); return stored && stored in THEMES ? stored as Theme : "light"; });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(() => window.innerWidth > 760);
  const [viewState, setViewState] = useState<SongViewState>({ transpose: 0, capo: 0, zoom: 1, chordScale: 1, diagramScale: 1, displayMode: "name", diagramLayout: "none", instrument: "guitar", columns: 1, autoScrollSpeed: 16, scrollTop: 0 });
  const [recentChords, setRecentChords] = useState<string[]>([]);
  const [activeChord, setActiveChord] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "error">("saved");
  const [notice, setNotice] = useState("");
  const [autoScrolling, setAutoScrolling] = useState(false);
  // Focus mode hides the navigation, library and song header so the score fills the screen.
  const [focusMode, setFocusMode] = useState(() => localStorage.getItem("guitar-score.focus") === "1");
  const [nativeMobile, setNativeMobile] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const scoreRef = useRef<HTMLDivElement>(null);
  const pinchBase = useRef<SongViewState | null>(null);
  const [pinchZoom, setPinchZoom] = useState<number | null>(null);
  const saveTimer = useRef<number | null>(null);
  // Id of the song whose saved view state is in `viewState`; guards against saving one song's state under another.
  const loadedStateId = useRef<string | null>(null);
  const [capoPrompt, setCapoPrompt] = useState<{ source: string; conflict: CapoConflict } | null>(null);
  // Capo conflicts the user chose to keep, as "songId:capo:tuneDown", so they are asked only once.
  const keptConflicts = useRef(new Set<string>());
  const [lastPlayed, setLastPlayed] = useState<Pick<SongViewState, "transpose" | "capo"> | null>(null);
  const [lastKeys, setLastKeys] = useState<Record<string, string>>({});
  // Latest values for timers and watcher callbacks, which outlive the render that created them.
  const songsRef = useRef(songs);
  songsRef.current = songs;
  const selectedIdRef = useRef(selectedId);
  selectedIdRef.current = selectedId;
  const syncFileRef = useRef<(path: string) => Promise<void>>(async () => {});
  const [libraryRoot, setLibraryRoot] = useState(() => localStorage.getItem("guitar-score.library-root"));

  const selected = songs.find((song) => song.id === selectedId) ?? songs[0];
  const tags = useMemo(() => [...new Set(songs.flatMap((song) => song.document.metadata.tags))], [songs]);
  const visibleSongs = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return songs.filter((song) => {
      const meta = song.document.metadata;
      const match = !needle || [meta.title, meta.artist, meta.composer, meta.tags.join(" "), song.document.source].join(" ").toLowerCase().includes(needle);
      return match && (!tagFilter || meta.tags.includes(tagFilter));
    }).sort((a, b) => sort === "title" ? a.document.metadata.title.localeCompare(b.document.metadata.title, "zh-Hant") : sort === "modified" ? b.modifiedAt - a.modifiedAt : b.lastOpenedAt - a.lastOpenedAt);
  }, [songs, query, tagFilter, sort]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("guitar-score.theme", theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEMES[theme].color);
  }, [theme]);

  useEffect(() => {
    if (!window.__TAURI_INTERNALS__) return;
    void isMobileRuntime().then(setNativeMobile);
    void libraryStorage.scanLibrary().then((scanned) => {
      if (!scanned.length) return;
      const loaded = dedupeSongIds(scanned);
      setSongs(loaded);
      void indexSongs(loaded);
      setSelectedId((current) => loaded.some((song) => song.id === current) ? current : loaded[0].id);
    }).catch(() => setNotice("無法重新開啟上次的曲譜資料夾，請重新選擇。"));
  }, []);

  useEffect(() => {
    if (!window.__TAURI_INTERNALS__ || !libraryRoot) return;
    let stop = () => {};
    let cancelled = false;
    let timer = 0;
    const pending = new Set<string>();
    let queue = Promise.resolve();
    void libraryStorage.watchLibrary((paths) => {
      paths.forEach((path) => pending.add(path));
      // Sync tools and atomic saves fire bursts of events; handle each file once the burst settles.
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const batch = [...pending];
        pending.clear();
        for (const path of batch) queue = queue.then(() => syncFileRef.current(path)).catch(() => {});
      }, 400);
    }).then((unwatch) => { if (cancelled) unwatch(); else stop = unwatch; })
      .catch(() => setNotice("無法監看曲譜資料夾，其他裝置的修改需重新開啟 App 才會出現。"));
    return () => { cancelled = true; window.clearTimeout(timer); stop(); };
  }, [libraryRoot]);

  useEffect(() => {
    if (!selected) return;
    let cancelled = false;
    loadedStateId.current = null;
    void preferencesRepository.getSongState(selected.id, { capo: selected.document.metadata.capo }).then((state) => {
      if (cancelled) return;
      loadedStateId.current = selected.id;
      setLastPlayed(state.savedAt ? { transpose: state.transpose, capo: state.capo } : null);
      setViewState(state);
    });
    void preferencesRepository.recentChords(selected.id).then(setRecentChords);
    return () => { cancelled = true; };
  }, [selected?.id]);

  useEffect(() => {
    if (!selected || loadedStateId.current !== selected.id) return;
    void preferencesRepository.saveSongState(selected.id, viewState);
    setLastKeys((current) => ({ ...current, [selected.id]: soundingKey(selected.document.metadata.key, selected.document.metadata.capo, viewState.transpose) }));
  }, [selected?.id, viewState]);

  useEffect(() => {
    if (workspace !== "library") return;
    let cancelled = false;
    void Promise.all(songs.map(async (song) => [song.id, soundingKey(song.document.metadata.key, song.document.metadata.capo, (await preferencesRepository.getSongState(song.id)).transpose)] as const))
      .then((entries) => { if (!cancelled) setLastKeys(Object.fromEntries(entries)); });
    return () => { cancelled = true; };
  }, [workspace, songs]);

  // Pinching the score scales lyrics, chords and diagrams together, within the toolbar's limits.
  usePinchZoom(scoreRef, mainRef, {
    start: () => { pinchBase.current = viewState; setPinchZoom(viewState.zoom); },
    scale: (factor) => {
      const base = pinchBase.current;
      if (!base) return;
      const zoom = clampScale(base.zoom * factor, .75, 3);
      setPinchZoom(zoom);
      setViewState((state) => ({ ...state, zoom, chordScale: clampScale(base.chordScale * factor, .7, 3, 1), diagramScale: clampScale(base.diagramScale * factor, .7, 1.6, 1) }));
    },
    end: () => { pinchBase.current = null; setPinchZoom(null); },
  }, workspace === "viewer");

  useEffect(() => {
    try { localStorage.setItem("guitar-score.focus", focusMode ? "1" : "0"); } catch { /* preference only */ }
    if (!focusMode) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape" && !document.querySelector(".tool-menu.open, .chord-drawer, .confirm-dialog")) setFocusMode(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focusMode]);

  useEffect(() => {
    if (!autoScrolling || !viewState.autoScrollSpeed) return;
    const timer = window.setInterval(() => mainRef.current?.scrollBy({ top: Math.max(1, viewState.autoScrollSpeed / 8), behavior: "auto" }), 100);
    return () => window.clearInterval(timer);
  }, [autoScrolling, viewState.autoScrollSpeed]);

  const updateSource = useCallback((source: string) => {
    if (!selected) return;
    const id = selected.id;
    const nextDocument = parseChordPro(source, selected.document.revision + 1);
    setSongs((current) => current.map((song) => song.id === id ? { ...song, document: nextDocument, modifiedAt: Date.now() } : song));
    schedulePersist(id);
  }, [selected]);

  function schedulePersist(id: string, delay = 750) {
    setSaveState("saving");
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    // Read the record when the timer fires so the save uses the latest text and file hash.
    saveTimer.current = window.setTimeout(() => {
      saveTimer.current = null;
      const record = songsRef.current.find((song) => song.id === id);
      if (record) void persistRecord(record);
    }, delay);
  }

  async function persistRecord(record: SongRecord) {
    const source = record.document.source;
    try {
      await preferencesRepository.saveDraft(record.id, source);
      const conflict = capoConflict(record.document);
      if (conflict && !keptConflicts.current.has(`${record.id}:${conflict.capo}:${conflict.tuneDown}`)) {
        setSaveState("error");
        setCapoPrompt({ source, conflict });
        return;
      }
      if (record.fileRef.scheme !== "memory" || !window.__TAURI_INTERNALS__) {
        const hash = await libraryStorage.writeSongAtomic(record.fileRef, source, record.contentHash);
        patchSong(record.id, { contentHash: hash, baseSource: source });
        void preferencesRepository.recordSync(record.id, { fileUri: record.fileRef.uri, baseSource: source, baseHash: hash, origin: "local" });
      }
      saveLocalSongs(songsRef.current);
      void indexSongs([record]);
      await preferencesRepository.clearDraft(record.id);
      setSaveState("saved");
    } catch (error) {
      if (String(error).includes("FILE_CONFLICT")) {
        // Someone else wrote the file since we last read it: merge with their version instead of failing.
        await syncFile(record.fileRef.uri);
        return;
      }
      await preferencesRepository.saveDraft(record.id, source, String(error));
      setSaveState("error");
      setNotice("儲存失敗，已保留復原草稿。");
    }
  }

  function patchSong(id: string, patch: Partial<SongRecord>) {
    setSongs((current) => current.map((song) => song.id === id ? { ...song, ...patch } : song));
  }

  /** Brings one song in line with its file after another app, device or sync tool changed it. */
  async function syncFile(path: string) {
    const record = songsRef.current.find((song) => samePath(song.fileRef.uri, path));
    const disk = await libraryStorage.readSongFile(record?.fileRef ?? { scheme: "path", uri: path, displayName: path.split(/[\\/]/).pop() ?? path });
    if (!record) {
      if (!disk) return;
      setSongs((current) => current.some((song) => samePath(song.fileRef.uri, path)) ? current : dedupeSongIds([disk, ...current]));
      void indexSongs([disk]);
      return;
    }
    const title = record.document.metadata.title;
    const decision = reconcile(record.baseSource ?? record.document.source, record.document.source, disk?.document.source ?? null);
    const takeDisk = (file: SongRecord): Partial<SongRecord> => ({ document: parseChordPro(file.document.source, record.document.revision + 1), contentHash: file.contentHash, baseSource: file.document.source, modifiedAt: file.modifiedAt });
    const external = (file: SongRecord) => void preferencesRepository.recordSync(record.id, { fileUri: record.fileRef.uri, baseSource: file.document.source, baseHash: file.contentHash ?? "", origin: "external" });
    switch (decision.type) {
      case "local-ahead":
        return;
      case "in-sync":
        patchSong(record.id, { contentHash: disk!.contentHash, baseSource: disk!.document.source });
        setSaveState("saved");
        return;
      case "reload":
        patchSong(record.id, takeDisk(disk!));
        external(disk!);
        void indexSongs([disk!]);
        if (record.id === selectedIdRef.current) setNotice(`「${title}」已由其他裝置或程式更新。`);
        return;
      case "merged": {
        const merged = { ...record, document: parseChordPro(decision.source, record.document.revision + 1), contentHash: disk!.contentHash, baseSource: disk!.document.source };
        setSongs((current) => current.map((song) => song.id === record.id ? merged : song));
        external(disk!);
        setNotice(`「${title}」在其他裝置也有修改，已自動合併。`);
        await persistRecord(merged);
        return;
      }
      case "conflict": {
        if (saveTimer.current) { window.clearTimeout(saveTimer.current); saveTimer.current = null; }
        const copy = await libraryStorage.createConflictCopy(record.fileRef, asConflictCopy(decision.local, record.id), conflictLabel());
        setSongs((current) => dedupeSongIds([copy, ...current.map((song) => song.id === record.id ? { ...song, ...takeDisk(disk!) } : song)]));
        external(disk!);
        void indexSongs([disk!, copy]);
        setSaveState("saved");
        setNotice(`「${title}」在其他裝置改到同一段。已保留其他裝置的版本，你的修改另存為衝突副本。`);
        return;
      }
      case "deleted":
        setSongs((current) => current.filter((song) => song.id !== record.id));
        void preferencesRepository.recordSync(record.id, { fileUri: record.fileRef.uri, baseSource: "", baseHash: "", origin: "external", deleted: true });
        if (record.id === selectedIdRef.current) setSelectedId(songsRef.current.find((song) => song.id !== record.id)?.id ?? "");
        setNotice(`「${title}」已在其他裝置或程式中刪除。`);
        return;
      case "restore":
        setNotice(`「${title}」已在其他地方被刪除，但你還有未儲存的修改，已重新建立檔案。`);
        await persistRecord({ ...record, contentHash: undefined });
        return;
    }
  }

  syncFileRef.current = syncFile;

  /** Conflict copy wins: write its text over the original song, then drop the copy. */
  async function keepConflictCopy(copy: SongRecord) {
    const originId = conflictOriginId(copy);
    const original = songsRef.current.find((song) => song.id === originId);
    if (!originId || !original) { setNotice("找不到原曲，可能已被刪除。"); return; }
    const updated = { ...original, document: parseChordPro(asOriginal(copy.document.source, originId), original.document.revision + 1), modifiedAt: Date.now() };
    setSongs((current) => current.filter((song) => song.id !== copy.id).map((song) => song.id === original.id ? updated : song));
    setSelectedId(original.id);
    await persistRecord(updated);
    await discardFile(copy);
    setNotice(`已用衝突副本取代「${original.document.metadata.title}」。`);
  }

  async function deleteConflictCopy(copy: SongRecord) {
    const originId = conflictOriginId(copy);
    setSongs((current) => current.filter((song) => song.id !== copy.id));
    setSelectedId(songsRef.current.find((song) => song.id === originId)?.id ?? songsRef.current.find((song) => song.id !== copy.id)?.id ?? "");
    await discardFile(copy);
    setNotice("已刪除衝突副本。");
  }

  async function discardFile(record: SongRecord) {
    try { await libraryStorage.deleteSong(record.fileRef); }
    catch (error) { setNotice(`無法刪除檔案：${String(error)}`); }
    saveLocalSongs(songsRef.current.filter((song) => song.id !== record.id));
  }

  function selectSong(id: string) {
    setSelectedId(id);
    setSongs((current) => current.map((song) => song.id === id ? { ...song, lastOpenedAt: Date.now() } : song));
    setWorkspace("viewer");
    setSidebarOpen(false);
  }

  async function createSong() {
    const source = createSongSource();
    let record: SongRecord;
    try { record = await libraryStorage.createSong(source, "未命名曲譜"); }
    catch {
      const document = parseChordPro(source);
      record = { id: document.metadata.appId, fileRef: { scheme: "memory", uri: document.metadata.appId, displayName: "未命名曲譜.cho" }, document, modifiedAt: Date.now(), lastOpenedAt: Date.now(), favorite: false };
      setNotice("尚未設定曲譜資料夾；目前先保存為 App 內草稿，可稍後匯出。");
    }
    setSongs((current) => [record, ...current]);
    setSelectedId(record.id);
    setWorkspace("editor");
    setEditorMode("source");
  }

  async function chooseLibrary() {
    const root = await libraryStorage.chooseLibraryRoot();
    if (!root) return;
    setLibraryRoot(root);
    const loaded = dedupeSongIds(await libraryStorage.scanLibrary(root));
    if (loaded.length) { setSongs(loaded); setSelectedId(loaded[0].id); void indexSongs(loaded); setNotice(`已載入 ${loaded.length} 首曲譜`); }
    else setNotice("資料夾已設定；目前沒有可辨識的曲譜檔。");
  }

  async function importSongs() {
    const imported = await libraryStorage.importSongs();
    if (!imported.length) return;
    setSongs((current) => { const known = new Set(current.map((song) => song.id)); return dedupeSongIds([...imported.filter((song) => !known.has(song.id)), ...current]); });
    setSelectedId(imported[0].id);
    void indexSongs(imported);
    setNotice(`已匯入 ${imported.length} 首曲譜`);
  }

  function updateMetadata(patch: Partial<SongMetadata>) {
    if (!selected) return;
    updateSource(applyMetadata(selected.document.source, { ...selected.document.metadata, ...patch }));
  }

  function insertChord(chord: string) {
    if (!selected) return;
    updateSource(`${selected.document.source.trimEnd()} [${chord}]\n`);
    void preferencesRepository.recordChord(selected.id, chord);
    setRecentChords((current) => [chord, ...current.filter((item) => item !== chord)].slice(0, 10));
  }

  if (!selected) return <div className="empty-app">{notice && <div className="notice" role="status">{notice}<button onClick={() => setNotice("")} aria-label="關閉通知">×</button></div>}<h1>TabForge 譜匠</h1><p>建立第一首可攜的文字吉他譜。</p><button className="primary" onClick={() => void createSong()}>建立曲譜</button></div>;

  return (
    <div className={`app-shell ${focusMode && workspace === "viewer" ? "focus-mode" : ""}`}>
      <header className="topbar">
        <div className="brand"><button className="icon-button mobile-only" onClick={() => setSidebarOpen(true)} aria-label="開啟曲庫">☰</button><img className="brand-mark" src="/brand-mark.svg" alt="匠" /><div><strong>譜匠</strong><small>TabForge</small></div></div>
        <nav className="workspace-tabs" aria-label="工作區"><button className={workspace === "library" ? "active" : ""} onClick={() => setWorkspace("library")}><span className="nav-symbol" aria-hidden="true">▤</span>曲庫</button><button className={workspace === "viewer" ? "active" : ""} onClick={() => setWorkspace("viewer")}><span className="nav-symbol" aria-hidden="true">♫</span>彈奏</button><button className={workspace === "editor" ? "active" : ""} onClick={() => setWorkspace("editor")}><span className="nav-symbol" aria-hidden="true">✎</span>製譜</button></nav>
        <div className="top-actions"><span className={`save-state ${saveState}`}>{saveState === "saved" ? "已儲存" : saveState === "saving" ? "儲存中…" : "尚未儲存"}</span><button className="icon-button theme-toggle" onClick={() => setTheme(THEMES[theme].next)} aria-label={`目前為${THEMES[theme].label}，點擊切換為${THEMES[THEMES[theme].next].label}`} title={`目前：${THEMES[theme].label}（點擊切換為${THEMES[THEMES[theme].next].label}）`}>{THEMES[theme].icon}</button></div>
      </header>
      {notice && <div className="notice" role="status">{notice}<button onClick={() => setNotice("")} aria-label="關閉通知">×</button></div>}
      <div className="workspace">
        <aside className={`library-sidebar ${sidebarOpen ? "open" : ""}`}>
          <div className="sidebar-head"><h2>我的曲庫 <span>{songs.length}</span></h2><button className="icon-button mobile-only" onClick={() => setSidebarOpen(false)}>×</button></div>
          <label className="search"><span>⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜尋歌曲、歌手或歌詞" /></label>
          <div className="library-actions"><button className="primary" onClick={() => void createSong()}>＋ 新增曲譜</button><button onClick={() => void importSongs()}>匯入</button></div>
          <div className="filters"><select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="排序"><option value="recent">最近開啟</option><option value="modified">最近修改</option><option value="title">標題</option></select><select value={tagFilter} onChange={(event) => setTagFilter(event.target.value)} aria-label="標籤篩選"><option value="">全部標籤</option>{tags.map((tag) => <option key={tag}>{tag}</option>)}</select></div>
          <div className="song-list">{visibleSongs.map((song) => <button key={song.id} className={`song-row ${song.id === selected.id ? "selected" : ""}`} onClick={() => selectSong(song.id)}><span className="song-avatar">{song.document.metadata.title.slice(0, 1)}</span><span className="song-summary"><strong>{song.document.metadata.title}{conflictOriginId(song) && <em className="conflict-badge">衝突副本</em>}</strong><small>{song.document.metadata.artist || "未設定演唱者"}</small><span>{song.document.metadata.key} 調 · {capoLabel(song.document.metadata.capo)}</span></span>{song.favorite && <span className="favorite">★</span>}</button>)}</div>
          {nativeMobile
            ? <div className="mobile-library-note"><strong>裝置內曲庫</strong><span>曲譜會離線保存於 App，透過「匯入／匯出」與其他裝置交換。</span></div>
            : <button className="choose-folder" onClick={() => void chooseLibrary()}>⌘ 設定曲譜資料夾</button>}
        </aside>
        <main className={`main-workspace mode-${workspace}`} ref={mainRef} onClick={() => autoScrolling && setAutoScrolling(false)}>
          {workspace === "library" ? <LibraryOverview songs={visibleSongs} lastKeys={lastKeys} onSelect={selectSong} onCreate={() => void createSong()} /> : workspace === "viewer" ? <>
            {conflictOriginId(selected) && <ConflictBanner copy={selected} original={songs.find((song) => song.id === conflictOriginId(selected))} onOpenOriginal={selectSong} onKeep={() => void keepConflictCopy(selected)} onDelete={() => void deleteConflictCopy(selected)} />}
            <SongHeader song={selected} onEdit={() => setWorkspace("editor")} onExport={() => void libraryStorage.exportSong(selected)} />
            <ViewerToolbar title={selected.document.metadata.title} focusMode={focusMode} onToggleFocus={() => setFocusMode((value) => !value)} metadata={selected.document.metadata} viewState={viewState} onChange={setViewState} lastPlayed={lastPlayed} autoScrolling={autoScrolling} onToggleAutoScroll={() => setAutoScrolling((value) => !value)} />
            <div className="score-container" ref={scoreRef}>{pinchZoom !== null && <div className="pinch-indicator" aria-live="polite">{Math.round(pinchZoom * 100)}%</div>}<ScoreRenderer document={selected.document} transpose={viewState.transpose} capo={viewState.capo} displayMode={viewState.displayMode} diagramLayout={viewState.diagramLayout} instrument={viewState.instrument} zoom={viewState.zoom} chordScale={viewState.chordScale} diagramScale={viewState.diagramScale} columns={viewState.columns} onChordClick={setActiveChord} /></div>
          </> : <>
            <div className="editor-topline"><div><button className="back-button" onClick={() => setWorkspace("viewer")}>← 完成</button><h1>{selected.document.metadata.title}</h1></div><div className="segmented"><button className={editorMode === "source" ? "active" : ""} onClick={() => setEditorMode("source")}>文字</button><button className={editorMode === "visual" ? "active" : ""} onClick={() => setEditorMode("visual")}>視覺</button></div><button className="details-toggle" onClick={() => setDetailsOpen((value) => !value)}>曲譜資料</button></div>
            <div className="chord-quickbar"><span>最近和弦</span>{(recentChords.length ? recentChords : COMMON_CHORDS.slice(0, 8)).map((chord) => <button key={chord} onClick={() => insertChord(chord)}>{chord}</button>)}<details><summary>全部</summary><div className="chord-menu">{COMMON_CHORDS.map((chord) => <button key={chord} onClick={() => insertChord(chord)}>{chord}</button>)}</div></details></div>
            <div className={`editor-layout ${detailsOpen ? "with-details" : ""}`}><section className="editor-pane">{editorMode === "source" ? <CodeEditor value={selected.document.source} onChange={updateSource} dark={theme === "dark"} /> : <VisualEditor document={selected.document} onBodyChange={(lines) => updateVisualBody(selected, lines, updateSource)} />}</section><section className="live-preview"><div className="pane-label">即時預覽</div><ScoreRenderer document={selected.document} transpose={0} displayMode="name" zoom={.9} chordScale={.9} diagramScale={1} columns={1} onChordClick={setActiveChord} /></section>{detailsOpen && <MetadataPanel metadata={selected.document.metadata} onChange={updateMetadata} errors={selected.document.errors} />}</div>
          </>}
        </main>
      </div>
      {capoPrompt && <CapoConflictDialog conflict={capoPrompt.conflict} onChoose={(choice) => {
        const { source, conflict } = capoPrompt;
        setCapoPrompt(null);
        if (choice === "keep") keptConflicts.current.add(`${selected.id}:${conflict.capo}:${conflict.tuneDown}`);
        updateSource(choice === "keep" ? source : resolveCapoConflict(source, choice));
      }} />}
      {activeChord && <ChordDrawer key={`${activeChord}-${workspace === "viewer" ? viewState.instrument : "guitar"}`} chord={activeChord} instrument={workspace === "viewer" ? viewState.instrument : "guitar"} onClose={() => setActiveChord(null)} />}
      <nav className="mobile-nav"><button onClick={() => { setWorkspace("library"); setSidebarOpen(false); }} className={workspace === "library" ? "active" : ""}>⌂<span>曲庫</span></button><button onClick={() => setWorkspace("viewer")} className={workspace === "viewer" ? "active" : ""}>♫<span>閱讀</span></button><button onClick={() => setWorkspace("editor")} className={workspace === "editor" ? "active" : ""}>✎<span>編輯</span></button></nav>
    </div>
  );
}

function SongHeader({ song, onEdit, onExport }: { song: SongRecord; onEdit: () => void; onExport: () => void }) { const meta = song.document.metadata; return <header className="song-header"><div><div className="eyebrow">{meta.tags.join(" · ") || "未分類"}</div><h1>{meta.title}</h1><p>{meta.artist || "未設定演唱者"}{meta.composer && ` · 曲：${meta.composer}`}</p></div><div className="song-actions"><button onClick={() => window.print()}>列印</button><button onClick={onExport}>匯出</button><button className="primary" onClick={onEdit}>編輯曲譜</button></div><div className="song-facts"><span><small>原調</small>{meta.originalKey || "—"}</span><span><small>男調建議</small>{meta.maleKey || "—"}</span><span><small>女調建議</small>{meta.femaleKey || "—"}</span><span><small>譜面調</small>{meta.key || "—"}</span><span><small>拍號</small>{meta.timeSignature || "—"}</span><span><small>速度</small>{meta.tempo || "—"}</span><span><small>建議 Capo</small>{capoLabel(meta.capo)}</span></div></header>; }


function ConflictBanner({ copy, original, onOpenOriginal, onKeep, onDelete }: { copy: SongRecord; original?: SongRecord; onOpenOriginal: (id: string) => void; onKeep: () => void; onDelete: () => void }) {
  // Both actions change files, so each needs a second click to confirm.
  const [confirming, setConfirming] = useState<"keep" | "delete" | null>(null);
  useEffect(() => setConfirming(null), [copy.id]);
  const originalTitle = original?.document.metadata.title ?? "原曲";
  return <div className="conflict-banner" role="status">
    <div><strong>這是「{originalTitle}」的衝突副本</strong><span>同一首歌在兩個地方改到同一段時，譜匠會保留兩個版本。檔案：{copy.fileRef.displayName}</span></div>
    {confirming
      ? <div className="conflict-actions"><span>{confirming === "keep" ? `用這個版本覆蓋「${originalTitle}」？` : "刪除這個衝突副本的檔案？"}</span><button className="primary" onClick={confirming === "keep" ? onKeep : onDelete}>{confirming === "keep" ? "確定取代" : "確定刪除"}</button><button onClick={() => setConfirming(null)}>取消</button></div>
      : <div className="conflict-actions">{original && <button onClick={() => onOpenOriginal(original.id)}>開啟原曲</button>}<button disabled={!original} onClick={() => setConfirming("keep")}>以此版本取代原曲</button><button onClick={() => setConfirming("delete")}>刪除此副本</button></div>}
  </div>;
}

function CapoConflictDialog({ conflict, onChoose }: { conflict: CapoConflict; onChoose: (choice: "tune-down" | "capo" | "keep") => void }) {
  const tuneDown = capoLabel(-conflict.tuneDown);
  return <div className="dialog-backdrop"><div className="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="capo-conflict-title">
    <div className="eyebrow">存檔前確認</div>
    <h2 id="capo-conflict-title">Capo 與降弦設定不一致</h2>
    <p>第 {conflict.line} 行是 <code>{`{capo: ${conflict.capo}}`}</code>，但曲譜同時標記 <code>{`{x-tune-down: ${conflict.tuneDown}}`}</code>（{tuneDown}）。可能是在其他軟體只改了 Capo。要以哪個為準？</p>
    <div className="dialog-choices">
      <button className="primary" onClick={() => onChoose("tune-down")}><strong>以{tuneDown}為準</strong><small>Capo 改為 {12 - conflict.tuneDown}</small></button>
      <button onClick={() => onChoose("capo")}><strong>以 Capo {conflict.capo} 為準</strong><small>移除降弦註記</small></button>
      <button onClick={() => onChoose("keep")}><strong>保留原樣存檔</strong><small>譜匠仍以{tuneDown}顯示</small></button>
    </div>
  </div></div>;
}

function MetadataPanel({ metadata, onChange, errors }: { metadata: SongMetadata; onChange: (patch: Partial<SongMetadata>) => void; errors: SongRecord["document"]["errors"] }) { const keyOptions = (empty?: string) => <>{empty !== undefined && <option value="">{empty}</option>}{ALL_KEYS.map((key) => <option key={key}>{key}</option>)}</>; return <aside className="metadata-panel"><div className="pane-label">曲譜資料</div><label>曲名<input value={metadata.title} onChange={(event) => onChange({ title: event.target.value })} /></label><label>演唱者<input value={metadata.artist} onChange={(event) => onChange({ artist: event.target.value })} /></label><div className="field-row"><label>譜面調<select value={metadata.key} onChange={(event) => onChange({ key: event.target.value })}>{keyOptions()}</select></label><label>原調<select value={metadata.originalKey} onChange={(event) => onChange({ originalKey: event.target.value })}>{keyOptions()}</select></label></div><div className="field-row"><label>男調建議<select value={metadata.maleKey} onChange={(event) => onChange({ maleKey: event.target.value })}>{keyOptions("未設定")}</select></label><label>女調建議<select value={metadata.femaleKey} onChange={(event) => onChange({ femaleKey: event.target.value })}>{keyOptions("未設定")}</select></label></div><div className="field-row"><label>拍號<select value={metadata.timeSignature} onChange={(event) => onChange({ timeSignature: event.target.value })}><option>4/4</option><option>3/4</option><option>6/8</option><option>2/4</option></select></label><label>速度<input type="number" value={metadata.tempo ?? ""} onChange={(event) => onChange({ tempo: Number(event.target.value) || null })} /></label></div><label>建議 Capo<select value={metadata.capo} onChange={(event) => onChange({ capo: Number(event.target.value) })}>{Array.from({ length: MAX_CAPO - MIN_CAPO + 1 }, (_, index) => MIN_CAPO + index).map((capo) => <option key={capo} value={capo}>{capoLabel(capo)}</option>)}</select></label><label>標籤<input value={metadata.tags.join(", ")} onChange={(event) => onChange({ tags: event.target.value.split(",").map((tag) => tag.trim()).filter(Boolean) })} /></label>{errors.length > 0 && <div className="diagnostics"><strong>格式提醒</strong>{errors.map((error, index) => <p key={index}>第 {error.line} 行：{error.message}</p>)}</div>}</aside>; }

function ChordDrawer({ chord, instrument, onClose }: { chord: string; instrument: Instrument; onClose: () => void }) { const voicings = findVoicings(chord, instrument); const [choice, setChoice] = useState(0); const voicing = voicings[choice] ?? voicings[0]; return <div className="drawer-backdrop" onClick={onClose}><aside className="chord-drawer" onClick={(event) => event.stopPropagation()}><button className="drawer-close" onClick={onClose}>×</button><div className="eyebrow">{instrument === "ukulele" ? "烏克麗麗" : "吉他"}和弦按法</div><h2>{chord}</h2>{voicing ? <><ChordDiagram voicing={voicing} /><p>{voicing.name}</p><div className="string-list">{[...voicing.tuning].reverse().map((note, index) => { const fret = [...voicing.frets].reverse()[index]; return <span key={index}>{note}<strong>{fret < 0 ? "×" : fret > 0 ? fret + voicing.baseFret - 1 : 0}</strong></span>; })}</div></> : <div className="no-voicing"><span>⌁</span><p>尚未收錄這個按法</p><button>建立自訂按法</button></div>}{voicings.length > 1 && <><h3>其他按法</h3><div className="diagram-grid">{voicings.map((item, index) => <button key={item.id} className={`voicing-choice${index === choice ? " active" : ""}`} onClick={() => setChoice(index)} title={item.name}><ChordDiagram compact voicing={item} showTitle={false} /></button>)}</div></>}</aside></div>; }

function LibraryOverview({ songs, lastKeys, onSelect, onCreate }: { songs: SongRecord[]; lastKeys: Record<string, string>; onSelect: (id: string) => void; onCreate: () => void }) {
  return <div className="library-overview">
    <div className="overview-heading"><div><div className="eyebrow">PERSONAL SONGBOOK</div><h1>今天想彈哪一首？</h1><p>所有曲譜都留在你的裝置與資料夾裡。</p></div><button className="primary" onClick={onCreate}>＋ 建立新曲譜</button></div>
    <section className="overview-section"><div className="section-title"><h2>最近使用</h2><span>{songs.length} 首</span></div><div className="song-card-grid">{songs.slice(0, 6).map((song) => {
      const meta = song.document.metadata;
      const baseKey = soundingKey(meta.key, meta.capo, 0);
      const lastKey = lastKeys[song.id] ?? baseKey;
      return <button key={song.id} className="song-card" onClick={() => onSelect(song.id)}>
        <div className="card-top">{conflictOriginId(song) ? <span className="card-tag conflict-badge">衝突副本</span> : <span className="card-tag">{meta.tags[0] || "曲譜"}</span>}<span className="card-key" title="上次彈的調">{lastKey}</span></div>
        <div className="card-title"><h3>{meta.title}</h3><p>{meta.artist || "未設定演唱者"}</p></div>
        <dl className="card-keys"><div><dt>原調</dt><dd>{meta.originalKey || "—"}</dd></div><div><dt>男調</dt><dd>{meta.maleKey || "—"}</dd></div><div><dt>女調</dt><dd>{meta.femaleKey || "—"}</dd></div></dl>
        <span className="card-meta">{meta.timeSignature} · {meta.tempo || "—"} BPM{lastKey !== baseKey && ` · 上次彈 ${lastKey} 調`}</span>
      </button>;
    })}</div></section>
  </div>;
}

function updateVisualBody(song: SongRecord, lines: string[], onChange: (source: string) => void) { let cursor = 0; const rebuilt = song.document.blocks.map((block) => block.type === "line" || block.type === "blank" ? (lines[cursor++] ?? block.raw) : block.raw); onChange(rebuilt.join("\n")); }
function clampScale(value: number, min: number, max: number, digits = 2) { return Math.min(max, Math.max(min, Number(value.toFixed(digits)))); }
/** File paths from the watcher and from scans can differ in Unicode normalization (macOS) and separators. */
function samePath(a: string, b: string) { return a.normalize("NFC").replace(/\\/g, "/") === b.normalize("NFC").replace(/\\/g, "/"); }
function loadLocalSongs() { try { const stored = localStorage.getItem("guitar-score.browser-library"); if (stored) return (JSON.parse(stored) as Array<Omit<SongRecord, "document"> & { source: string }>).map((song) => ({ ...song, document: parseChordPro(song.source) })); } catch { /* use samples */ } return SAMPLE_SONGS; }
function saveLocalSongs(songs: SongRecord[]) { localStorage.setItem("guitar-score.browser-library", JSON.stringify(songs.map(({ document, ...song }) => ({ ...song, source: document.source })))); }
declare global { interface Window { __TAURI_INTERNALS__?: unknown } }

export default App;
