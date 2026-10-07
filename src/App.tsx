import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createSongSource, parseChordPro, updateMetadata as applyMetadata } from "./domain/chordpro";
import { ALL_KEYS, keyAt, pitchDistance } from "./domain/transpose";
import { BUILTIN_VOICINGS, findVoicing } from "./domain/chords";
import type { ChordDisplayMode, SongMetadata, SongRecord, SongViewState } from "./domain/types";
import { SAMPLE_SONGS } from "./data/sample";
import { isMobileRuntime, libraryStorage } from "./services/storage";
import { indexSongs, preferencesRepository } from "./services/repository";
import { CodeEditor } from "./components/CodeEditor";
import { VisualEditor } from "./components/VisualEditor";
import { ScoreRenderer } from "./components/ScoreRenderer";
import { ChordDiagram } from "./components/ChordDiagram";
import "./App.css";

type Workspace = "library" | "viewer" | "editor";
type EditorMode = "source" | "visual";
type Theme = "light" | "dark";

const COMMON_CHORDS = ["C", "Cm", "C7", "D", "Dm", "D7", "E", "Em", "E7", "F", "Fm", "G", "G7", "A", "Am", "A7", "Bm", "Bm7", "Em7"];

function App() {
  const [songs, setSongs] = useState<SongRecord[]>(() => loadLocalSongs());
  const [selectedId, setSelectedId] = useState(songs[0]?.id ?? "");
  const [workspace, setWorkspace] = useState<Workspace>("viewer");
  const [editorMode, setEditorMode] = useState<EditorMode>("source");
  const [query, setQuery] = useState("");
  const [tagFilter, setTagFilter] = useState("");
  const [sort, setSort] = useState("recent");
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem("guitar-score.theme") as Theme) || "light");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(() => window.innerWidth > 760);
  const [viewState, setViewState] = useState<SongViewState>({ transpose: 0, capo: 0, zoom: 1, chordScale: 1, diagramScale: 1, displayMode: "name", columns: 1, autoScrollSpeed: 16, scrollTop: 0 });
  const [recentChords, setRecentChords] = useState<string[]>([]);
  const [activeChord, setActiveChord] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "error">("saved");
  const [notice, setNotice] = useState("");
  const [autoScrolling, setAutoScrolling] = useState(false);
  const [nativeMobile, setNativeMobile] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const saveTimer = useRef<number | null>(null);
  // Id of the song whose saved view state is in `viewState`; guards against saving one song's state under another.
  const loadedStateId = useRef<string | null>(null);
  const [lastKeys, setLastKeys] = useState<Record<string, string>>({});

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
  }, [theme]);

  useEffect(() => {
    if (!window.__TAURI_INTERNALS__) return;
    void isMobileRuntime().then(setNativeMobile);
    void libraryStorage.scanLibrary().then((loaded) => {
      if (!loaded.length) return;
      setSongs(loaded);
      void indexSongs(loaded);
      setSelectedId((current) => loaded.some((song) => song.id === current) ? current : loaded[0].id);
    }).catch(() => setNotice("無法重新開啟上次的曲譜資料夾，請重新選擇。"));
  }, []);

  useEffect(() => {
    if (!selected) return;
    let cancelled = false;
    loadedStateId.current = null;
    void preferencesRepository.getSongState(selected.id, { capo: selected.document.metadata.capo }).then((state) => {
      if (cancelled) return;
      loadedStateId.current = selected.id;
      setViewState(state);
    });
    void preferencesRepository.recentChords(selected.id).then(setRecentChords);
    return () => { cancelled = true; };
  }, [selected?.id]);

  useEffect(() => {
    if (!selected || loadedStateId.current !== selected.id) return;
    void preferencesRepository.saveSongState(selected.id, viewState);
    setLastKeys((current) => ({ ...current, [selected.id]: keyAt(selected.document.metadata.key, viewState.transpose) }));
  }, [selected?.id, viewState]);

  useEffect(() => {
    if (workspace !== "library") return;
    let cancelled = false;
    void Promise.all(songs.map(async (song) => [song.id, keyAt(song.document.metadata.key, (await preferencesRepository.getSongState(song.id)).transpose)] as const))
      .then((entries) => { if (!cancelled) setLastKeys(Object.fromEntries(entries)); });
    return () => { cancelled = true; };
  }, [workspace, songs]);

  useEffect(() => {
    if (!autoScrolling || !viewState.autoScrollSpeed) return;
    const timer = window.setInterval(() => mainRef.current?.scrollBy({ top: Math.max(1, viewState.autoScrollSpeed / 8), behavior: "auto" }), 100);
    return () => window.clearInterval(timer);
  }, [autoScrolling, viewState.autoScrollSpeed]);

  const updateSource = useCallback((source: string) => {
    if (!selected) return;
    const nextDocument = parseChordPro(source, selected.document.revision + 1);
    const nextSongs = songs.map((song) => song.id === selected.id ? { ...song, document: nextDocument, modifiedAt: Date.now() } : song);
    setSongs(nextSongs);
    setSaveState("saving");
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(async () => {
      try {
        await preferencesRepository.saveDraft(selected.id, source);
        if (selected.fileRef.scheme !== "memory" || !window.__TAURI_INTERNALS__) {
          const hash = await libraryStorage.writeSongAtomic(selected.fileRef, source, selected.contentHash);
          setSongs((current) => current.map((song) => song.id === selected.id ? { ...song, contentHash: hash } : song));
        }
        saveLocalSongs(nextSongs);
        void indexSongs(nextSongs.filter((song) => song.id === selected.id));
        await preferencesRepository.clearDraft(selected.id);
        setSaveState("saved");
      } catch (error) {
        await preferencesRepository.saveDraft(selected.id, source, String(error));
        setSaveState("error");
        setNotice("儲存失敗，已保留復原草稿。檔案可能已由其他程式修改。");
      }
    }, 750);
  }, [selected, songs]);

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
    const loaded = await libraryStorage.scanLibrary(root);
    if (loaded.length) { setSongs(loaded); setSelectedId(loaded[0].id); void indexSongs(loaded); setNotice(`已載入 ${loaded.length} 首曲譜`); }
    else setNotice("資料夾已設定；目前沒有可辨識的曲譜檔。");
  }

  async function importSongs() {
    const imported = await libraryStorage.importSongs();
    if (!imported.length) return;
    setSongs((current) => { const known = new Set(current.map((song) => song.id)); return [...imported.filter((song) => !known.has(song.id)), ...current]; });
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

  function changeTargetKey(key: string) {
    if (selected) setViewState((state) => ({ ...state, transpose: pitchDistance(selected.document.metadata.key, key) }));
  }

  function setCapo(capo: number) {
    setViewState((state) => ({ ...state, capo: Math.min(12, Math.max(0, capo)) }));
  }

  const playKey = selected ? keyAt(selected.document.metadata.key, viewState.transpose) : "";

  if (!selected) return <div className="empty-app"><h1>TabForge 譜匠</h1><p>建立第一首可攜的文字吉他譜。</p><button className="primary" onClick={() => void createSong()}>建立曲譜</button></div>;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand"><button className="icon-button mobile-only" onClick={() => setSidebarOpen(true)} aria-label="開啟曲庫">☰</button><img className="brand-mark" src="/brand-mark.svg" alt="匠" /><div><strong>譜匠</strong><small>TabForge</small></div></div>
        <nav className="workspace-tabs" aria-label="工作區"><button className={workspace === "library" ? "active" : ""} onClick={() => setWorkspace("library")}><span className="nav-symbol" aria-hidden="true">▤</span>曲庫</button><button className={workspace === "viewer" ? "active" : ""} onClick={() => setWorkspace("viewer")}><span className="nav-symbol" aria-hidden="true">♫</span>彈奏</button><button className={workspace === "editor" ? "active" : ""} onClick={() => setWorkspace("editor")}><span className="nav-symbol" aria-hidden="true">✎</span>製譜</button></nav>
        <div className="top-actions"><span className={`save-state ${saveState}`}>{saveState === "saved" ? "已儲存" : saveState === "saving" ? "儲存中…" : "尚未儲存"}</span><button className="icon-button" onClick={() => setTheme(theme === "light" ? "dark" : "light")} aria-label="切換深色模式">{theme === "light" ? "☾" : "☀"}</button></div>
      </header>
      {notice && <div className="notice" role="status">{notice}<button onClick={() => setNotice("")} aria-label="關閉通知">×</button></div>}
      <div className="workspace">
        <aside className={`library-sidebar ${sidebarOpen ? "open" : ""}`}>
          <div className="sidebar-head"><h2>我的曲庫 <span>{songs.length}</span></h2><button className="icon-button mobile-only" onClick={() => setSidebarOpen(false)}>×</button></div>
          <label className="search"><span>⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜尋歌曲、歌手或歌詞" /></label>
          <div className="library-actions"><button className="primary" onClick={() => void createSong()}>＋ 新增曲譜</button><button onClick={() => void importSongs()}>匯入</button></div>
          <div className="filters"><select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="排序"><option value="recent">最近開啟</option><option value="modified">最近修改</option><option value="title">標題</option></select><select value={tagFilter} onChange={(event) => setTagFilter(event.target.value)} aria-label="標籤篩選"><option value="">全部標籤</option>{tags.map((tag) => <option key={tag}>{tag}</option>)}</select></div>
          <div className="song-list">{visibleSongs.map((song) => <button key={song.id} className={`song-row ${song.id === selected.id ? "selected" : ""}`} onClick={() => selectSong(song.id)}><span className="song-avatar">{song.document.metadata.title.slice(0, 1)}</span><span className="song-summary"><strong>{song.document.metadata.title}</strong><small>{song.document.metadata.artist || "未設定演唱者"}</small><span>{song.document.metadata.key} 調 · Capo {song.document.metadata.capo || "—"}</span></span>{song.favorite && <span className="favorite">★</span>}</button>)}</div>
          {nativeMobile
            ? <div className="mobile-library-note"><strong>裝置內曲庫</strong><span>曲譜會離線保存於 App，透過「匯入／匯出」與其他裝置交換。</span></div>
            : <button className="choose-folder" onClick={() => void chooseLibrary()}>⌘ 設定曲譜資料夾</button>}
        </aside>
        <main className={`main-workspace mode-${workspace}`} ref={mainRef} onClick={() => autoScrolling && setAutoScrolling(false)}>
          {workspace === "library" ? <LibraryOverview songs={visibleSongs} lastKeys={lastKeys} onSelect={selectSong} onCreate={() => void createSong()} /> : workspace === "viewer" ? <>
            <SongHeader song={selected} onEdit={() => setWorkspace("editor")} onExport={() => void libraryStorage.exportSong(selected)} />
            <div className="viewer-tools">
              <div className="tool-group transpose-control"><span>移調</span><button onClick={() => setViewState((state) => ({ ...state, transpose: state.transpose - 1 }))}>−</button><select value={playKey} onChange={(event) => changeTargetKey(event.target.value)}>{ALL_KEYS.map((key) => <option key={key}>{key}</option>)}</select><button onClick={() => setViewState((state) => ({ ...state, transpose: state.transpose + 1 }))}>＋</button></div>
              <KeyPresets metadata={selected.document.metadata} playKey={playKey} onSelect={changeTargetKey} />
              <div className="tool-group capo-control"><span>Capo</span><button aria-label="Capo 降一格" disabled={viewState.capo <= 0} onClick={() => setCapo(viewState.capo - 1)}>−</button><output aria-live="polite">{viewState.capo || "不夾"}</output><button aria-label="Capo 升一格" disabled={viewState.capo >= 12} onClick={() => setCapo(viewState.capo + 1)}>＋</button>{viewState.capo > 0 && <small className="capo-hint">實際 {playKey} 調 · 按 {keyAt(playKey, -viewState.capo)} 指型</small>}</div>
              <label className="tool-group">顯示 <select value={viewState.displayMode} onChange={(event) => setViewState((state) => ({ ...state, displayMode: event.target.value as ChordDisplayMode }))}><option value="name">和弦名稱</option><option value="diagram">和弦圖</option><option value="degree">級數</option></select></label>
              <div className="tool-group diagram-scale-control"><span>歌詞字級</span><button aria-label="縮小歌詞字級" disabled={viewState.zoom <= .75} onClick={() => setViewState((state) => ({ ...state, zoom: Math.max(.75, Number((state.zoom - .1).toFixed(2))) }))}>A−</button><output aria-live="polite">{Math.round(viewState.zoom * 100)}%</output><button aria-label="放大歌詞字級" disabled={viewState.zoom >= 1.6} onClick={() => setViewState((state) => ({ ...state, zoom: Math.min(1.6, Number((state.zoom + .1).toFixed(2))) }))}>A＋</button></div>
              <div className="tool-group diagram-scale-control"><span>和弦字級</span><button aria-label="縮小和弦字級" disabled={viewState.chordScale <= .7} onClick={() => setViewState((state) => ({ ...state, chordScale: Math.max(.7, Number((state.chordScale - .1).toFixed(1))) }))}>A−</button><output aria-live="polite">{Math.round(viewState.chordScale * 100)}%</output><button aria-label="放大和弦字級" disabled={viewState.chordScale >= 1.6} onClick={() => setViewState((state) => ({ ...state, chordScale: Math.min(1.6, Number((state.chordScale + .1).toFixed(1))) }))}>A＋</button></div>
              {viewState.displayMode === "diagram" && <div className="tool-group diagram-scale-control"><span>和弦圖大小</span><button aria-label="縮小和弦圖" onClick={() => setViewState((state) => ({ ...state, diagramScale: Math.max(.7, Number((state.diagramScale - .1).toFixed(1))) }))}>−</button><output aria-live="polite">{Math.round(viewState.diagramScale * 100)}%</output><button aria-label="放大和弦圖" onClick={() => setViewState((state) => ({ ...state, diagramScale: Math.min(1.6, Number((state.diagramScale + .1).toFixed(1))) }))}>＋</button></div>}
              <button className={autoScrolling ? "active-button" : ""} onClick={(event) => { event.stopPropagation(); setAutoScrolling((value) => !value); }}>{autoScrolling ? "暫停捲動" : "自動捲動"}</button>
            </div><div className="score-container"><ScoreRenderer document={selected.document} transpose={viewState.transpose} capo={viewState.capo} displayMode={viewState.displayMode} zoom={viewState.zoom} chordScale={viewState.chordScale} diagramScale={viewState.diagramScale} columns={viewState.columns} onChordClick={setActiveChord} /></div>
          </> : <>
            <div className="editor-topline"><div><button className="back-button" onClick={() => setWorkspace("viewer")}>← 完成</button><h1>{selected.document.metadata.title}</h1></div><div className="segmented"><button className={editorMode === "source" ? "active" : ""} onClick={() => setEditorMode("source")}>文字</button><button className={editorMode === "visual" ? "active" : ""} onClick={() => setEditorMode("visual")}>視覺</button></div><button className="details-toggle" onClick={() => setDetailsOpen((value) => !value)}>曲譜資料</button></div>
            <div className="chord-quickbar"><span>最近和弦</span>{(recentChords.length ? recentChords : COMMON_CHORDS.slice(0, 8)).map((chord) => <button key={chord} onClick={() => insertChord(chord)}>{chord}</button>)}<details><summary>全部</summary><div className="chord-menu">{COMMON_CHORDS.map((chord) => <button key={chord} onClick={() => insertChord(chord)}>{chord}</button>)}</div></details></div>
            <div className={`editor-layout ${detailsOpen ? "with-details" : ""}`}><section className="editor-pane">{editorMode === "source" ? <CodeEditor value={selected.document.source} onChange={updateSource} dark={theme === "dark"} /> : <VisualEditor document={selected.document} onBodyChange={(lines) => updateVisualBody(selected, lines, updateSource)} />}</section><section className="live-preview"><div className="pane-label">即時預覽</div><ScoreRenderer document={selected.document} transpose={0} displayMode="name" zoom={.9} chordScale={.9} diagramScale={1} columns={1} onChordClick={setActiveChord} /></section>{detailsOpen && <MetadataPanel metadata={selected.document.metadata} onChange={updateMetadata} errors={selected.document.errors} />}</div>
          </>}
        </main>
      </div>
      {activeChord && <ChordDrawer chord={activeChord} onClose={() => setActiveChord(null)} />}
      <nav className="mobile-nav"><button onClick={() => { setWorkspace("library"); setSidebarOpen(false); }} className={workspace === "library" ? "active" : ""}>⌂<span>曲庫</span></button><button onClick={() => setWorkspace("viewer")} className={workspace === "viewer" ? "active" : ""}>♫<span>閱讀</span></button><button onClick={() => setWorkspace("editor")} className={workspace === "editor" ? "active" : ""}>✎<span>編輯</span></button></nav>
    </div>
  );
}

function SongHeader({ song, onEdit, onExport }: { song: SongRecord; onEdit: () => void; onExport: () => void }) { const meta = song.document.metadata; return <header className="song-header"><div><div className="eyebrow">{meta.tags.join(" · ") || "未分類"}</div><h1>{meta.title}</h1><p>{meta.artist || "未設定演唱者"}{meta.composer && ` · 曲：${meta.composer}`}</p></div><div className="song-actions"><button onClick={() => window.print()}>列印</button><button onClick={onExport}>匯出</button><button className="primary" onClick={onEdit}>編輯曲譜</button></div><div className="song-facts"><span><small>原調</small>{meta.originalKey || "—"}</span><span><small>男調建議</small>{meta.maleKey || "—"}</span><span><small>女調建議</small>{meta.femaleKey || "—"}</span><span><small>譜面調</small>{meta.key || "—"}</span><span><small>拍號</small>{meta.timeSignature || "—"}</span><span><small>速度</small>{meta.tempo || "—"}</span><span><small>建議 Capo</small>{meta.capo || "—"}</span></div></header>; }

function KeyPresets({ metadata, playKey, onSelect }: { metadata: SongMetadata; playKey: string; onSelect: (key: string) => void }) {
  const presets = [["原調", metadata.originalKey], ["男調", metadata.maleKey], ["女調", metadata.femaleKey]].filter(([, key]) => key);
  if (!presets.length) return null;
  return <div className="tool-group key-presets"><span>快選</span>{presets.map(([label, key]) => <button key={label} className={pitchDistance(key, playKey) === 0 ? "active-button" : ""} onClick={() => onSelect(key)}>{label} {key}</button>)}</div>;
}

function MetadataPanel({ metadata, onChange, errors }: { metadata: SongMetadata; onChange: (patch: Partial<SongMetadata>) => void; errors: SongRecord["document"]["errors"] }) { const keyOptions = (empty?: string) => <>{empty !== undefined && <option value="">{empty}</option>}{ALL_KEYS.map((key) => <option key={key}>{key}</option>)}</>; return <aside className="metadata-panel"><div className="pane-label">曲譜資料</div><label>曲名<input value={metadata.title} onChange={(event) => onChange({ title: event.target.value })} /></label><label>演唱者<input value={metadata.artist} onChange={(event) => onChange({ artist: event.target.value })} /></label><div className="field-row"><label>譜面調<select value={metadata.key} onChange={(event) => onChange({ key: event.target.value })}>{keyOptions()}</select></label><label>原調<select value={metadata.originalKey} onChange={(event) => onChange({ originalKey: event.target.value })}>{keyOptions()}</select></label></div><div className="field-row"><label>男調建議<select value={metadata.maleKey} onChange={(event) => onChange({ maleKey: event.target.value })}>{keyOptions("未設定")}</select></label><label>女調建議<select value={metadata.femaleKey} onChange={(event) => onChange({ femaleKey: event.target.value })}>{keyOptions("未設定")}</select></label></div><div className="field-row"><label>拍號<select value={metadata.timeSignature} onChange={(event) => onChange({ timeSignature: event.target.value })}><option>4/4</option><option>3/4</option><option>6/8</option><option>2/4</option></select></label><label>速度<input type="number" value={metadata.tempo ?? ""} onChange={(event) => onChange({ tempo: Number(event.target.value) || null })} /></label></div><label>建議 Capo<select value={metadata.capo} onChange={(event) => onChange({ capo: Number(event.target.value) })}>{Array.from({ length: 13 }, (_, index) => <option key={index} value={index}>{index || "不夾"}</option>)}</select></label><label>標籤<input value={metadata.tags.join(", ")} onChange={(event) => onChange({ tags: event.target.value.split(",").map((tag) => tag.trim()).filter(Boolean) })} /></label>{errors.length > 0 && <div className="diagnostics"><strong>格式提醒</strong>{errors.map((error, index) => <p key={index}>第 {error.line} 行：{error.message}</p>)}</div>}</aside>; }

function ChordDrawer({ chord, onClose }: { chord: string; onClose: () => void }) { const voicing = findVoicing(chord); return <div className="drawer-backdrop" onClick={onClose}><aside className="chord-drawer" onClick={(event) => event.stopPropagation()}><button className="drawer-close" onClick={onClose}>×</button><div className="eyebrow">和弦按法</div><h2>{chord}</h2>{voicing ? <><ChordDiagram voicing={voicing} /><p>{voicing.name}</p><div className="string-list">{[...voicing.tuning].reverse().map((note, index) => <span key={index}>{note}<strong>{[...voicing.frets].reverse()[index] < 0 ? "×" : [...voicing.frets].reverse()[index]}</strong></span>)}</div></> : <div className="no-voicing"><span>⌁</span><p>尚未收錄這個按法</p><button>建立自訂按法</button></div>}<h3>其他常用和弦</h3><div className="diagram-grid">{BUILTIN_VOICINGS.slice(0, 4).map((item) => <ChordDiagram compact key={item.id} voicing={item} />)}</div></aside></div>; }

function LibraryOverview({ songs, lastKeys, onSelect, onCreate }: { songs: SongRecord[]; lastKeys: Record<string, string>; onSelect: (id: string) => void; onCreate: () => void }) {
  return <div className="library-overview">
    <div className="overview-heading"><div><div className="eyebrow">PERSONAL SONGBOOK</div><h1>今天想彈哪一首？</h1><p>所有曲譜都留在你的裝置與資料夾裡。</p></div><button className="primary" onClick={onCreate}>＋ 建立新曲譜</button></div>
    <section className="overview-section"><div className="section-title"><h2>最近使用</h2><span>{songs.length} 首</span></div><div className="song-card-grid">{songs.slice(0, 6).map((song) => {
      const meta = song.document.metadata;
      const lastKey = lastKeys[song.id] ?? meta.key;
      return <button key={song.id} className="song-card" onClick={() => onSelect(song.id)}>
        <div className="card-top"><span className="card-tag">{meta.tags[0] || "曲譜"}</span><span className="card-key" title="上次彈的調">{lastKey}</span></div>
        <div className="card-title"><h3>{meta.title}</h3><p>{meta.artist || "未設定演唱者"}</p></div>
        <dl className="card-keys"><div><dt>原調</dt><dd>{meta.originalKey || "—"}</dd></div><div><dt>男調</dt><dd>{meta.maleKey || "—"}</dd></div><div><dt>女調</dt><dd>{meta.femaleKey || "—"}</dd></div></dl>
        <span className="card-meta">{meta.timeSignature} · {meta.tempo || "—"} BPM{lastKey !== meta.key && ` · 上次彈 ${lastKey} 調`}</span>
      </button>;
    })}</div></section>
  </div>;
}

function updateVisualBody(song: SongRecord, lines: string[], onChange: (source: string) => void) { let cursor = 0; const rebuilt = song.document.blocks.map((block) => block.type === "line" || block.type === "blank" ? (lines[cursor++] ?? block.raw) : block.raw); onChange(rebuilt.join("\n")); }
function loadLocalSongs() { try { const stored = localStorage.getItem("guitar-score.browser-library"); if (stored) return (JSON.parse(stored) as Array<Omit<SongRecord, "document"> & { source: string }>).map((song) => ({ ...song, document: parseChordPro(song.source) })); } catch { /* use samples */ } return SAMPLE_SONGS; }
function saveLocalSongs(songs: SongRecord[]) { localStorage.setItem("guitar-score.browser-library", JSON.stringify(songs.map(({ document, ...song }) => ({ ...song, source: document.source })))); }
declare global { interface Window { __TAURI_INTERNALS__?: unknown } }

export default App;
