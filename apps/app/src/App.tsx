import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { capoConflict, createSongSource, parseChordPro, resolveCapoConflict, updateMetadata as applyMetadata, type CapoConflict } from "@tabforge/core/chordpro";
import { MAX_CAPO, MIN_CAPO, capoLabel } from "@tabforge/core/capo";
import { ALL_KEYS, soundingKey } from "@tabforge/core/transpose";
import type { SongMetadata, SongRecord, SongViewState } from "@tabforge/core/types";
import { SAMPLE_SONGS } from "./data/sample";
import { fileRefForUri, isMobileRuntime, libraryStorage } from "./services/storage";
import { indexSongs, preferencesRepository } from "./services/repository";
import { CodeEditor } from "./components/CodeEditor";
import { VisualEditor } from "./components/VisualEditor";
import { ChordDrawer } from "@tabforge/viewer/ChordDrawer";
import { ScoreRenderer } from "@tabforge/viewer/ScoreRenderer";
import { ViewerToolbar } from "@tabforge/viewer/ViewerToolbar";
import { usePinchZoom } from "./hooks/usePinchZoom";
import { LOCALES, isRtl, t } from "@tabforge/core/i18n";
import { tx, useLocale } from "@tabforge/viewer/i18n";
import { applyLocale, describeError, loadLocalePreference, resolveLocale, saveLocalePreference, type LocalePreference } from "./i18n";
import { asConflictCopy, asOriginal, conflictLabel, conflictOriginId, dedupeSongIds, reconcile } from "@tabforge/core/sync";
import "@tabforge/viewer/viewer.css";
import "./App.css";

type Workspace = "library" | "viewer" | "editor";
type EditorMode = "source" | "visual";
type Theme = "light" | "eink" | "dark";

// Toggle order and labels; the button shows the current theme.
const THEMES: Record<Theme, { next: Theme; icon: string; label: "theme.light" | "theme.eink" | "theme.dark"; color: string }> = {
  light: { next: "eink", icon: "☀", label: "theme.light", color: "#ede7dc" },
  eink: { next: "dark", icon: "E", label: "theme.eink", color: "#ffffff" },
  dark: { next: "light", icon: "☾", label: "theme.dark", color: "#0e0c0a" },
};

const COMMON_CHORDS = ["C", "Cm", "C7", "D", "Dm", "D7", "E", "Em", "E7", "F", "Fm", "G", "G7", "A", "Am", "A7", "Bm", "Bm7", "Em7"];

function App() {
  const locale = useLocale();
  const [localePreference, setLocalePreference] = useState<LocalePreference>(loadLocalePreference);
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
  const [libraryName, setLibraryName] = useState(() => libraryStorage.libraryName());
  // Songs from the in-app library to offer copying into a folder that was just bound (mobile).
  const [deviceSongs, setDeviceSongs] = useState<SongRecord[]>([]);
  // Files handed over by "Open with" / double-click, waiting for the user to choose what to do.
  const [openedFiles, setOpenedFiles] = useState<SongRecord[]>([]);
  const [canImportOpened, setCanImportOpened] = useState(true);
  // Songs opened in place from outside the library; they stay listed only for this session.
  const openedOnly = useRef(new Set<string>());

  const selected = songs.find((song) => song.id === selectedId) ?? songs[0];
  const tags = useMemo(() => [...new Set(songs.flatMap((song) => song.document.metadata.tags))], [songs]);
  const visibleSongs = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return songs.filter((song) => {
      const meta = song.document.metadata;
      const match = !needle || [meta.title, meta.artist, meta.composer, meta.tags.join(" "), song.document.source].join(" ").toLowerCase().includes(needle);
      return match && (!tagFilter || meta.tags.includes(tagFilter));
    }).sort((a, b) => sort === "title" ? a.document.metadata.title.localeCompare(b.document.metadata.title, locale) : sort === "modified" ? b.modifiedAt - a.modifiedAt : b.lastOpenedAt - a.lastOpenedAt);
  }, [songs, query, tagFilter, sort, locale]);

  useEffect(() => {
    saveLocalePreference(localePreference);
    applyLocale(resolveLocale(localePreference));
  }, [localePreference]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("guitar-score.theme", theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEMES[theme].color);
  }, [theme]);

  useEffect(() => {
    if (!window.__TAURI_INTERNALS__) return;
    void isMobileRuntime().then(setNativeMobile);
    void loadLibrary().catch(async (error) => {
      if (!String(error).includes("FOLDER_LOST")) { setNotice(t("notice.reopenFailed")); return; }
      // The bound folder is gone or no longer permitted; storage fell back to the in-app library.
      setNotice(t("notice.folderLost"));
      setLibraryRoot(localStorage.getItem("guitar-score.library-root"));
      setLibraryName(null);
      await loadLibrary().catch(() => {});
    });
  }, []);

  useEffect(() => {
    if (!window.__TAURI_INTERNALS__) return;
    let stop = () => {};
    let cancelled = false;
    const collect = async () => {
      const opened = await libraryStorage.takeOpenedFiles().catch(() => []);
      // A file that already is a library song (double-clicked inside the folder) just opens.
      const known = opened.find((file) => songsRef.current.some((song) => samePath(song.fileRef.uri, file.fileRef.uri)));
      if (known) selectSong(songsRef.current.find((song) => samePath(song.fileRef.uri, known.fileRef.uri))!.id);
      const files = opened.filter((file) => !songsRef.current.some((song) => samePath(song.fileRef.uri, file.fileRef.uri)));
      if (!files.length) return;
      setCanImportOpened(await libraryStorage.hasLibrary());
      setOpenedFiles((current) => [...current, ...files.filter((file) => !current.some((queued) => samePath(queued.fileRef.uri, file.fileRef.uri)))]);
    };
    void collect();
    void libraryStorage.onFilesOpened(() => void collect()).then((unlisten) => { if (cancelled) unlisten(); else stop = unlisten; });
    return () => { cancelled = true; stop(); };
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
      .catch(() => setNotice(t("notice.watchFailed")));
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
      setNotice(t("notice.saveFailed"));
    }
  }

  function patchSong(id: string, patch: Partial<SongRecord>) {
    setSongs((current) => current.map((song) => song.id === id ? { ...song, ...patch } : song));
  }

  /** Scans the current library and shows it; keeps songs opened in place from outside it. */
  async function loadLibrary() {
    const scanned = await libraryStorage.scanLibrary();
    if (!scanned.length) return;
    const extra = songsRef.current.filter((song) => openedOnly.current.has(song.id));
    const loaded = dedupeSongIds([...scanned, ...extra]);
    setSongs(loaded);
    void indexSongs(scanned);
    setSelectedId((current) => loaded.some((song) => song.id === current) ? current : loaded[0].id);
  }

  /** Brings one song in line with its file after another app, device or sync tool changed it. */
  async function syncFile(path: string) {
    const record = songsRef.current.find((song) => samePath(song.fileRef.uri, path));
    const disk = await libraryStorage.readSongFile(record?.fileRef ?? fileRefForUri(path));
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
        if (record.id === selectedIdRef.current) setNotice(t("notice.reloaded", { title }));
        return;
      case "merged": {
        const merged = { ...record, document: parseChordPro(decision.source, record.document.revision + 1), contentHash: disk!.contentHash, baseSource: disk!.document.source };
        setSongs((current) => current.map((song) => song.id === record.id ? merged : song));
        external(disk!);
        setNotice(t("notice.merged", { title }));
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
        setNotice(t("notice.conflict", { title }));
        return;
      }
      case "deleted":
        setSongs((current) => current.filter((song) => song.id !== record.id));
        void preferencesRepository.recordSync(record.id, { fileUri: record.fileRef.uri, baseSource: "", baseHash: "", origin: "external", deleted: true });
        if (record.id === selectedIdRef.current) setSelectedId(songsRef.current.find((song) => song.id !== record.id)?.id ?? "");
        setNotice(t("notice.deleted", { title }));
        return;
      case "restore":
        setNotice(t("notice.restored", { title }));
        await persistRecord({ ...record, contentHash: undefined });
        return;
    }
  }

  syncFileRef.current = syncFile;

  /** Conflict copy wins: write its text over the original song, then drop the copy. */
  async function keepConflictCopy(copy: SongRecord) {
    const originId = conflictOriginId(copy);
    const original = songsRef.current.find((song) => song.id === originId);
    if (!originId || !original) { setNotice(t("notice.originalMissing")); return; }
    const updated = { ...original, document: parseChordPro(asOriginal(copy.document.source, originId), original.document.revision + 1), modifiedAt: Date.now() };
    setSongs((current) => current.filter((song) => song.id !== copy.id).map((song) => song.id === original.id ? updated : song));
    setSelectedId(original.id);
    await persistRecord(updated);
    await discardFile(copy);
    setNotice(t("notice.replacedWithCopy", { title: original.document.metadata.title }));
  }

  async function deleteConflictCopy(copy: SongRecord) {
    const originId = conflictOriginId(copy);
    setSongs((current) => current.filter((song) => song.id !== copy.id));
    setSelectedId(songsRef.current.find((song) => song.id === originId)?.id ?? songsRef.current.find((song) => song.id !== copy.id)?.id ?? "");
    await discardFile(copy);
    setNotice(t("notice.copyDeleted"));
  }

  async function discardFile(record: SongRecord) {
    try { await libraryStorage.deleteSong(record.fileRef); }
    catch (error) { setNotice(t("notice.deleteFileFailed", { error: describeError(error) })); }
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
    try { record = await libraryStorage.createSong(source, t("song.untitled")); }
    catch {
      const document = parseChordPro(source);
      record = { id: document.metadata.appId, fileRef: { scheme: "memory", uri: document.metadata.appId, displayName: `${t("song.untitled")}.cho` }, document, modifiedAt: Date.now(), lastOpenedAt: Date.now(), favorite: false };
      setNotice(t("notice.draftOnly"));
    }
    setSongs((current) => [record, ...current]);
    setSelectedId(record.id);
    setWorkspace("editor");
    setEditorMode("source");
  }

  async function chooseLibrary() {
    const fromDevice = nativeMobile && !libraryName;
    let root: string | null;
    try { root = await libraryStorage.chooseLibraryRoot(); }
    catch (error) { setNotice(t("notice.bindFailed", { error: describeError(error) })); return; }
    if (!root) return;
    setLibraryRoot(root);
    setLibraryName(libraryStorage.libraryName());
    let loaded: SongRecord[];
    try { loaded = dedupeSongIds(await libraryStorage.scanLibrary(root)); }
    catch (error) { setNotice(t("notice.readFolderFailed", { error: describeError(error) })); return; }
    showLibrary(loaded);
    if (fromDevice) {
      // Offer to bring the in-app songs along; ones already in the folder (same x-app-id) are skipped.
      const known = new Set(loaded.map((song) => song.id));
      const pending = (await libraryStorage.scanDeviceLibrary()).filter((song) => !known.has(song.id));
      if (pending.length) setDeviceSongs(pending);
    }
  }

  function showLibrary(loaded: SongRecord[]) {
    openedOnly.current.clear();
    // Desktop keeps showing the current songs for an empty folder; a mobile folder replaces the
    // in-app library, so its (possibly empty) contents are what the list must show.
    if (loaded.length || nativeMobile) setSongs(loaded);
    if (loaded.length) { setSelectedId(loaded[0].id); void indexSongs(loaded); setNotice(t("notice.loaded", { count: loaded.length })); }
    else setNotice(t("notice.folderEmpty"));
  }

  async function copyDeviceSongs(records: SongRecord[]) {
    setDeviceSongs([]);
    const copied: SongRecord[] = [];
    for (const record of records) {
      try { copied.push(await libraryStorage.importSource(record.document.source)); }
      catch (error) { setNotice(t("notice.copySongFailed", { title: record.document.metadata.title, error: describeError(error) })); }
    }
    if (!copied.length) return;
    setSongs((current) => dedupeSongIds([...copied, ...current]));
    setSelectedId(copied[0].id);
    void indexSongs(copied);
    setNotice(t("notice.copiedToFolder", { count: copied.length, folder: libraryStorage.libraryName() ?? t("library.defaultFolderName") }));
  }

  async function switchToDeviceLibrary() {
    try { await libraryStorage.unbindFolder(); }
    catch (error) { setNotice(t("notice.unbindFailed", { error: describeError(error) })); return; }
    setLibraryRoot(localStorage.getItem("guitar-score.library-root"));
    setLibraryName(null);
    const loaded = dedupeSongIds(await libraryStorage.scanLibrary().catch(() => []));
    openedOnly.current.clear();
    setSongs(loaded);
    if (loaded.length) setSelectedId(loaded[0].id);
    setNotice(t("notice.backToDevice"));
  }

  async function resolveOpened(file: SongRecord, choice: "library" | "copy" | "open" | "cancel") {
    setOpenedFiles((current) => current.filter((queued) => queued !== file));
    if (choice === "cancel") return;
    if (choice === "library") { selectSong(file.id); return; }
    if (choice === "open") {
      openedOnly.current.add(file.id);
      setSongs((current) => dedupeSongIds([{ ...file, lastOpenedAt: Date.now() }, ...current.filter((song) => !samePath(song.fileRef.uri, file.fileRef.uri))]));
      setSelectedId(file.id);
      setWorkspace("viewer");
      setNotice(t("notice.openedInPlace", { title: file.document.metadata.title }));
      return;
    }
    try {
      const copy = await libraryStorage.importSource(file.document.source);
      setSongs((current) => dedupeSongIds([copy, ...current]));
      setSelectedId(copy.id);
      setWorkspace("viewer");
      void indexSongs([copy]);
      setNotice(t("notice.copiedToLibrary", { title: copy.document.metadata.title }));
    } catch (error) {
      setNotice(t("notice.copyToLibraryFailed", { error: describeError(error) }));
    }
  }

  async function importSongs() {
    const imported = await libraryStorage.importSongs();
    if (!imported.length) return;
    setSongs((current) => { const known = new Set(current.map((song) => song.id)); return dedupeSongIds([...imported.filter((song) => !known.has(song.id)), ...current]); });
    setSelectedId(imported[0].id);
    void indexSongs(imported);
    setNotice(t("notice.imported", { count: imported.length }));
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

  // Shown over the empty screen too: a newly bound folder or an opened file can arrive with no songs listed.
  const libraryDialogs = !capoPrompt && (openedFiles[0]
    ? <OpenedFileDialog file={openedFiles[0]} inLibrary={songs.find((song) => song.id === openedFiles[0].id && !samePath(song.fileRef.uri, openedFiles[0].fileRef.uri) && !openedOnly.current.has(song.id))} canImport={canImportOpened} onChoose={(choice) => void resolveOpened(openedFiles[0], choice)} />
    : deviceSongs.length > 0 && <CopyDeviceSongsDialog count={deviceSongs.length} folder={libraryName ?? t("library.defaultFolderName")} onChoose={(copy) => copy ? void copyDeviceSongs(deviceSongs) : setDeviceSongs([])} />);

  if (!selected) return <div className="empty-app">{libraryDialogs}{notice && <div className="notice" role="status">{notice}<button onClick={() => setNotice("")} aria-label={t("notice.dismiss")}>×</button></div>}<h1>TabForge 譜匠</h1><p>{t("empty.lead")}</p><button className="primary" onClick={() => void createSong()}>{t("empty.create")}</button></div>;

  return (
    <div className={`app-shell ${focusMode && workspace === "viewer" ? "focus-mode" : ""}`}>
      <header className="topbar">
        <div className="brand"><button className="icon-button mobile-only" onClick={() => setSidebarOpen(true)} aria-label={t("nav.openLibrary")}>☰</button><img className="brand-mark" src="/brand-mark.svg" alt="匠" /><div><strong>譜匠</strong><small>TabForge</small></div></div>
        <nav className="workspace-tabs" aria-label={t("nav.workspaces")}><button className={workspace === "library" ? "active" : ""} onClick={() => setWorkspace("library")}><span className="nav-symbol" aria-hidden="true">▤</span>{t("nav.library")}</button><button className={workspace === "viewer" ? "active" : ""} onClick={() => setWorkspace("viewer")}><span className="nav-symbol" aria-hidden="true">♫</span>{t("nav.play")}</button><button className={workspace === "editor" ? "active" : ""} onClick={() => setWorkspace("editor")}><span className="nav-symbol" aria-hidden="true">✎</span>{t("nav.write")}</button></nav>
        <div className="top-actions"><span className={`save-state ${saveState}`}>{t(saveState === "saved" ? "save.saved" : saveState === "saving" ? "save.saving" : "save.unsaved")}</span><button className="icon-button theme-toggle" onClick={() => setTheme(THEMES[theme].next)} aria-label={t("theme.toggleLabel", { current: t(THEMES[theme].label), next: t(THEMES[THEMES[theme].next].label) })} title={t("theme.toggleTitle", { current: t(THEMES[theme].label), next: t(THEMES[THEMES[theme].next].label) })}>{THEMES[theme].icon}</button></div>
      </header>
      {notice && <div className="notice" role="status">{notice}<button onClick={() => setNotice("")} aria-label={t("notice.dismiss")}>×</button></div>}
      <div className="workspace">
        <aside className={`library-sidebar ${sidebarOpen ? "open" : ""}`}>
          <div className="sidebar-head"><h2>{t("library.mine")} <span>{songs.length}</span></h2><button className="icon-button mobile-only" onClick={() => setSidebarOpen(false)} aria-label={t("nav.closeLibrary")}>×</button></div>
          <label className="search"><span>⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("library.search")} /></label>
          <div className="library-actions"><button className="primary" onClick={() => void createSong()}>＋ {t("library.new")}</button><button onClick={() => void importSongs()}>{t("library.import")}</button></div>
          <div className="filters"><select value={sort} onChange={(event) => setSort(event.target.value)} aria-label={t("library.sort")}><option value="recent">{t("library.sortRecent")}</option><option value="modified">{t("library.sortModified")}</option><option value="title">{t("library.sortTitle")}</option></select><select value={tagFilter} onChange={(event) => setTagFilter(event.target.value)} aria-label={t("library.tagFilter")}><option value="">{t("library.allTags")}</option>{tags.map((tag) => <option key={tag}>{tag}</option>)}</select></div>
          <div className="song-list">{visibleSongs.map((song) => <button key={song.id} className={`song-row ${song.id === selected.id ? "selected" : ""}`} onClick={() => selectSong(song.id)}><span className="song-avatar">{song.document.metadata.title.slice(0, 1)}</span><span className="song-summary"><strong>{song.document.metadata.title}{conflictOriginId(song) && <em className="conflict-badge">{t("library.conflictCopy")}</em>}</strong><small>{song.document.metadata.artist || t("song.noArtist")}</small><span>{t("song.keyName", { key: song.document.metadata.key })} · {capoLabel(song.document.metadata.capo)}</span></span>{song.favorite && <span className="favorite">★</span>}</button>)}</div>
          {nativeMobile
            ? libraryName
              ? <div className="mobile-library-note"><strong>{t("library.folderNamed", { name: libraryName })}</strong><span>{t("library.folderHint")}</span><div className="mobile-library-actions"><button onClick={() => void chooseLibrary()}>{t("library.changeFolder")}</button><button onClick={() => void switchToDeviceLibrary()}>{t("library.useDevice")}</button></div></div>
              : <div className="mobile-library-note"><strong>{t("library.device")}</strong><span>{t("library.deviceHint")}</span><div className="mobile-library-actions"><button onClick={() => void chooseLibrary()}>{t("library.bindFolder")}</button></div></div>
            : <button className="choose-folder" onClick={() => void chooseLibrary()}>⌘ {t("library.chooseFolder")}</button>}
          <LanguagePicker value={localePreference} onChange={setLocalePreference} />
        </aside>
        <main className={`main-workspace mode-${workspace}`} ref={mainRef} onClick={() => autoScrolling && setAutoScrolling(false)}>
          {workspace === "library" ? <LibraryOverview songs={visibleSongs} lastKeys={lastKeys} onSelect={selectSong} onCreate={() => void createSong()} /> : workspace === "viewer" ? <>
            {conflictOriginId(selected) && <ConflictBanner copy={selected} original={songs.find((song) => song.id === conflictOriginId(selected))} onOpenOriginal={selectSong} onKeep={() => void keepConflictCopy(selected)} onDelete={() => void deleteConflictCopy(selected)} />}
            <SongHeader song={selected} onEdit={() => setWorkspace("editor")} onExport={() => void libraryStorage.exportSong(selected)} />
            <ViewerToolbar title={selected.document.metadata.title} focusMode={focusMode} onToggleFocus={() => setFocusMode((value) => !value)} metadata={selected.document.metadata} viewState={viewState} onChange={setViewState} lastPlayed={lastPlayed} autoScrolling={autoScrolling} onToggleAutoScroll={() => setAutoScrolling((value) => !value)} />
            <div className="score-container" ref={scoreRef}>{pinchZoom !== null && <div className="pinch-indicator" aria-live="polite">{Math.round(pinchZoom * 100)}%</div>}<ScoreRenderer document={selected.document} transpose={viewState.transpose} capo={viewState.capo} displayMode={viewState.displayMode} diagramLayout={viewState.diagramLayout} instrument={viewState.instrument} zoom={viewState.zoom} chordScale={viewState.chordScale} diagramScale={viewState.diagramScale} columns={viewState.columns} onChordClick={setActiveChord} /></div>
          </> : <>
            <div className="editor-topline"><div><button className="back-button" onClick={() => setWorkspace("viewer")}>{isRtl(locale) ? "→" : "←"} {t("editor.done")}</button><h1>{selected.document.metadata.title}</h1></div><div className="segmented"><button className={editorMode === "source" ? "active" : ""} onClick={() => setEditorMode("source")}>{t("editor.text")}</button><button className={editorMode === "visual" ? "active" : ""} onClick={() => setEditorMode("visual")}>{t("editor.visual")}</button></div><button className="details-toggle" onClick={() => setDetailsOpen((value) => !value)}>{t("editor.details")}</button></div>
            <div className="chord-quickbar"><span>{t("editor.recentChords")}</span>{(recentChords.length ? recentChords : COMMON_CHORDS.slice(0, 8)).map((chord) => <button key={chord} onClick={() => insertChord(chord)}>{chord}</button>)}<details><summary>{t("editor.allChords")}</summary><div className="chord-menu">{COMMON_CHORDS.map((chord) => <button key={chord} onClick={() => insertChord(chord)}>{chord}</button>)}</div></details></div>
            <div className={`editor-layout ${detailsOpen ? "with-details" : ""}`}><section className="editor-pane" dir="ltr">{editorMode === "source" ? <CodeEditor value={selected.document.source} onChange={updateSource} dark={theme === "dark"} /> : <VisualEditor document={selected.document} onBodyChange={(lines) => updateVisualBody(selected, lines, updateSource)} />}</section><section className="live-preview"><div className="pane-label">{t("editor.preview")}</div><ScoreRenderer document={selected.document} transpose={0} displayMode="name" zoom={.9} chordScale={.9} diagramScale={1} columns={1} onChordClick={setActiveChord} /></section>{detailsOpen && <MetadataPanel metadata={selected.document.metadata} onChange={updateMetadata} errors={selected.document.errors} />}</div>
          </>}
        </main>
      </div>
      {libraryDialogs}
      {capoPrompt && <CapoConflictDialog conflict={capoPrompt.conflict} onChoose={(choice) => {
        const { source, conflict } = capoPrompt;
        setCapoPrompt(null);
        if (choice === "keep") keptConflicts.current.add(`${selected.id}:${conflict.capo}:${conflict.tuneDown}`);
        updateSource(choice === "keep" ? source : resolveCapoConflict(source, choice));
      }} />}
      {activeChord && <ChordDrawer key={`${activeChord}-${workspace === "viewer" ? viewState.instrument : "guitar"}`} chord={activeChord} instrument={workspace === "viewer" ? viewState.instrument : "guitar"} onClose={() => setActiveChord(null)} emptyAction={<button>{t("editor.customVoicing")}</button>} />}
      <nav className="mobile-nav"><button onClick={() => { setWorkspace("library"); setSidebarOpen(false); }} className={workspace === "library" ? "active" : ""}>⌂<span>{t("nav.library")}</span></button><button onClick={() => setWorkspace("viewer")} className={workspace === "viewer" ? "active" : ""}>♫<span>{t("nav.read")}</span></button><button onClick={() => setWorkspace("editor")} className={workspace === "editor" ? "active" : ""}>✎<span>{t("nav.edit")}</span></button></nav>
    </div>
  );
}

function LanguagePicker({ value, onChange }: { value: LocalePreference; onChange: (value: LocalePreference) => void }) {
  return <label className="language-picker"><span aria-hidden="true">🌐</span>
    <select value={value} onChange={(event) => onChange(event.target.value as LocalePreference)} aria-label={t("language.label")}>
      <option value="system">{t("language.system")}</option>
      {LOCALES.map((locale) => <option key={locale.code} value={locale.code} lang={locale.code}>{locale.name}</option>)}
    </select>
  </label>;
}

function SongHeader({ song, onEdit, onExport }: { song: SongRecord; onEdit: () => void; onExport: () => void }) { const meta = song.document.metadata; return <header className="song-header"><div><div className="eyebrow">{meta.tags.join(" · ") || t("song.uncategorized")}</div><h1>{meta.title}</h1><p>{meta.artist || t("song.noArtist")}{meta.composer && ` · ${t("song.composer", { name: meta.composer })}`}</p></div><div className="song-actions"><button onClick={() => window.print()}>{t("song.print")}</button><button onClick={onExport}>{t("song.export")}</button><button className="primary" onClick={onEdit}>{t("song.edit")}</button></div><div className="song-facts"><span><small>{t("song.originalKey")}</small>{meta.originalKey || "—"}</span><span><small>{t("song.maleKey")}</small>{meta.maleKey || "—"}</span><span><small>{t("song.femaleKey")}</small>{meta.femaleKey || "—"}</span><span><small>{t("song.writtenKey")}</small>{meta.key || "—"}</span><span><small>{t("song.time")}</small>{meta.timeSignature || "—"}</span><span><small>{t("song.tempo")}</small>{meta.tempo || "—"}</span><span><small>{t("song.suggestedCapo")}</small>{capoLabel(meta.capo)}</span></div></header>; }


function ConflictBanner({ copy, original, onOpenOriginal, onKeep, onDelete }: { copy: SongRecord; original?: SongRecord; onOpenOriginal: (id: string) => void; onKeep: () => void; onDelete: () => void }) {
  // Both actions change files, so each needs a second click to confirm.
  const [confirming, setConfirming] = useState<"keep" | "delete" | null>(null);
  useEffect(() => setConfirming(null), [copy.id]);
  const originalTitle = original?.document.metadata.title ?? t("conflict.originalFallback");
  return <div className="conflict-banner" role="status">
    <div><strong>{t("conflict.title", { title: originalTitle })}</strong><span>{t("conflict.body", { file: copy.fileRef.displayName })}</span></div>
    {confirming
      ? <div className="conflict-actions"><span>{confirming === "keep" ? t("conflict.confirmKeep", { title: originalTitle }) : t("conflict.confirmDelete")}</span><button className="primary" onClick={confirming === "keep" ? onKeep : onDelete}>{t(confirming === "keep" ? "conflict.doReplace" : "conflict.doDelete")}</button><button onClick={() => setConfirming(null)}>{t("common.cancel")}</button></div>
      : <div className="conflict-actions">{original && <button onClick={() => onOpenOriginal(original.id)}>{t("conflict.openOriginal")}</button>}<button disabled={!original} onClick={() => setConfirming("keep")}>{t("conflict.replace")}</button><button onClick={() => setConfirming("delete")}>{t("conflict.delete")}</button></div>}
  </div>;
}

function CapoConflictDialog({ conflict, onChoose }: { conflict: CapoConflict; onChoose: (choice: "tune-down" | "capo" | "keep") => void }) {
  const tuneDown = capoLabel(-conflict.tuneDown);
  return <div className="dialog-backdrop"><div className="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="capo-conflict-title">
    <div className="eyebrow">{t("capoDialog.eyebrow")}</div>
    <h2 id="capo-conflict-title">{t("capoDialog.title")}</h2>
    <p>{tx("capoDialog.body", { line: conflict.line, capo: <code>{`{capo: ${conflict.capo}}`}</code>, tuneDown: <code>{`{x-tune-down: ${conflict.tuneDown}}`}</code>, label: tuneDown })}</p>
    <div className="dialog-choices">
      <button className="primary" onClick={() => onChoose("tune-down")}><strong>{t("capoDialog.useTuneDown", { label: tuneDown })}</strong><small>{t("capoDialog.useTuneDownHint", { capo: 12 - conflict.tuneDown })}</small></button>
      <button onClick={() => onChoose("capo")}><strong>{t("capoDialog.useCapo", { capo: conflict.capo })}</strong><small>{t("capoDialog.useCapoHint")}</small></button>
      <button onClick={() => onChoose("keep")}><strong>{t("capoDialog.keep")}</strong><small>{t("capoDialog.keepHint", { label: tuneDown })}</small></button>
    </div>
  </div></div>;
}

function OpenedFileDialog({ file, inLibrary, canImport, onChoose }: { file: SongRecord; inLibrary?: SongRecord; canImport: boolean; onChoose: (choice: "library" | "copy" | "open" | "cancel") => void }) {
  const title = file.document.metadata.title || file.fileRef.displayName;
  return <div className="dialog-backdrop"><div className="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="opened-file-title">
    <div className="eyebrow">{t("opened.eyebrow")}</div>
    <h2 id="opened-file-title">{title}</h2>
    <p>{inLibrary ? tx("opened.inLibrary", { file: <code>{inLibrary.fileRef.displayName}</code> }) : tx("opened.from", { file: <code>{file.fileRef.displayName}</code> })} {t("opened.how")}</p>
    <div className="dialog-choices">
      {inLibrary
        ? <button className="primary" onClick={() => onChoose("library")}><strong>{t("opened.openLibrary")}</strong><small>{t("opened.openLibraryHint")}</small></button>
        : <button className="primary" disabled={!canImport} onClick={() => onChoose("copy")}><strong>{t("opened.copy")}</strong><small>{t(canImport ? "opened.copyHint" : "opened.copyDisabledHint")}</small></button>}
      <button onClick={() => onChoose("open")}><strong>{t("opened.openOnly")}</strong><small>{t("opened.openOnlyHint")}</small></button>
      <button onClick={() => onChoose("cancel")}><strong>{t("common.cancel")}</strong><small>{t("opened.cancelHint")}</small></button>
    </div>
  </div></div>;
}

function CopyDeviceSongsDialog({ count, folder, onChoose }: { count: number; folder: string; onChoose: (copy: boolean) => void }) {
  return <div className="dialog-backdrop"><div className="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="copy-device-title">
    <div className="eyebrow">{t("library.bindFolder")}</div>
    <h2 id="copy-device-title">{t("copyDevice.title")}</h2>
    <p>{t("copyDevice.body", { count, folder })}</p>
    <div className="dialog-choices">
      <button className="primary" onClick={() => onChoose(true)}><strong>{t("copyDevice.copy", { count })}</strong><small>{t("copyDevice.copyHint")}</small></button>
      <button onClick={() => onChoose(false)}><strong>{t("copyDevice.skip")}</strong><small>{t("copyDevice.skipHint")}</small></button>
    </div>
  </div></div>;
}

function MetadataPanel({ metadata, onChange, errors }: { metadata: SongMetadata; onChange: (patch: Partial<SongMetadata>) => void; errors: SongRecord["document"]["errors"] }) { const keyOptions = (empty?: string) => <>{empty !== undefined && <option value="">{empty}</option>}{ALL_KEYS.map((key) => <option key={key}>{key}</option>)}</>; return <aside className="metadata-panel"><div className="pane-label">{t("editor.details")}</div><label>{t("song.title")}<input value={metadata.title} onChange={(event) => onChange({ title: event.target.value })} /></label><label>{t("song.artist")}<input value={metadata.artist} onChange={(event) => onChange({ artist: event.target.value })} /></label><div className="field-row"><label>{t("song.writtenKey")}<select value={metadata.key} onChange={(event) => onChange({ key: event.target.value })}>{keyOptions()}</select></label><label>{t("song.originalKey")}<select value={metadata.originalKey} onChange={(event) => onChange({ originalKey: event.target.value })}>{keyOptions()}</select></label></div><div className="field-row"><label>{t("song.maleKey")}<select value={metadata.maleKey} onChange={(event) => onChange({ maleKey: event.target.value })}>{keyOptions(t("common.notSet"))}</select></label><label>{t("song.femaleKey")}<select value={metadata.femaleKey} onChange={(event) => onChange({ femaleKey: event.target.value })}>{keyOptions(t("common.notSet"))}</select></label></div><div className="field-row"><label>{t("song.time")}<select value={metadata.timeSignature} onChange={(event) => onChange({ timeSignature: event.target.value })}><option>4/4</option><option>3/4</option><option>6/8</option><option>2/4</option></select></label><label>{t("song.tempo")}<input type="number" value={metadata.tempo ?? ""} onChange={(event) => onChange({ tempo: Number(event.target.value) || null })} /></label></div><label>{t("song.suggestedCapo")}<select value={metadata.capo} onChange={(event) => onChange({ capo: Number(event.target.value) })}>{Array.from({ length: MAX_CAPO - MIN_CAPO + 1 }, (_, index) => MIN_CAPO + index).map((capo) => <option key={capo} value={capo}>{capoLabel(capo)}</option>)}</select></label><label>{t("song.tags")}<input value={metadata.tags.join(", ")} onChange={(event) => onChange({ tags: event.target.value.split(",").map((tag) => tag.trim()).filter(Boolean) })} /></label>{errors.length > 0 && <div className="diagnostics"><strong>{t("editor.diagnostics")}</strong>{errors.map((error, index) => <p key={index}>{t("editor.lineIssue", { line: error.line, message: t(error.code, error.params) })}</p>)}</div>}</aside>; }

function LibraryOverview({ songs, lastKeys, onSelect, onCreate }: { songs: SongRecord[]; lastKeys: Record<string, string>; onSelect: (id: string) => void; onCreate: () => void }) {
  return <div className="library-overview">
    <div className="overview-heading"><div><div className="eyebrow">{t("overview.eyebrow")}</div><h1>{t("overview.title")}</h1><p>{t("overview.lead")}</p></div><button className="primary" onClick={onCreate}>＋ {t("overview.create")}</button></div>
    <section className="overview-section"><div className="section-title"><h2>{t("overview.recent")}</h2><span>{t("overview.count", { count: songs.length })}</span></div><div className="song-card-grid">{songs.slice(0, 6).map((song) => {
      const meta = song.document.metadata;
      const baseKey = soundingKey(meta.key, meta.capo, 0);
      const lastKey = lastKeys[song.id] ?? baseKey;
      return <button key={song.id} className="song-card" onClick={() => onSelect(song.id)}>
        <div className="card-top">{conflictOriginId(song) ? <span className="card-tag conflict-badge">{t("library.conflictCopy")}</span> : <span className="card-tag">{meta.tags[0] || t("overview.defaultTag")}</span>}<span className="card-key" title={t("overview.lastKeyTitle")}>{lastKey}</span></div>
        <div className="card-title"><h3>{meta.title}</h3><p>{meta.artist || t("song.noArtist")}</p></div>
        <dl className="card-keys"><div><dt>{t("overview.original")}</dt><dd>{meta.originalKey || "—"}</dd></div><div><dt>{t("overview.male")}</dt><dd>{meta.maleKey || "—"}</dd></div><div><dt>{t("overview.female")}</dt><dd>{meta.femaleKey || "—"}</dd></div></dl>
        <span className="card-meta">{meta.timeSignature} · {meta.tempo || "—"} BPM{lastKey !== baseKey && ` · ${t("overview.lastPlayed", { key: lastKey })}`}</span>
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

export default App;
