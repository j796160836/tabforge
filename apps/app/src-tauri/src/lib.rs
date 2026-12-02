use notify::{EventKind, RecommendedWatcher, RecursiveMode, Watcher};
use serde::Serialize;
use sha2::{Digest, Sha256};
use std::{fs, io::Write, path::{Path, PathBuf}, sync::Mutex, time::UNIX_EPOCH};
use tauri::{AppHandle, Emitter, Manager, Runtime};
use tauri_plugin_sql::{Migration, MigrationKind};
use uuid::Uuid;
use walkdir::WalkDir;

const SUPPORTED_EXTENSIONS: &[&str] = &["cho", "chordpro", "crd", "txt"];

#[derive(Serialize)]
struct SongFile {
    path: String,
    display_name: String,
    source: String,
    hash: String,
    modified_at: u64,
}

/// The active library watcher; replacing it drops (and stops) the previous one.
#[derive(Default)]
struct LibraryWatcher(Mutex<Option<RecommendedWatcher>>);

/// Songs handed over by the OS ("Open with", double-click, command-line arguments) that the
/// webview has not picked up yet. A cold start queues them before the webview is listening.
#[derive(Default)]
struct PendingOpened(Mutex<Vec<String>>);

#[derive(Clone, Serialize)]
struct LibraryChange {
    paths: Vec<String>,
}

fn is_song_path(path: &Path) -> bool {
    let name = path.file_name().and_then(|name| name.to_str()).unwrap_or("");
    // Skip hidden files, including the .tmp/.backup files written by write_song_atomic.
    if name.starts_with('.') { return false; }
    let extension = path.extension().and_then(|value| value.to_str()).unwrap_or("").to_ascii_lowercase();
    SUPPORTED_EXTENSIONS.contains(&extension.as_str())
}

fn content_hash(source: &str) -> String {
    hex::encode(Sha256::digest(source.as_bytes()))
}

#[tauri::command]
fn runtime_platform() -> &'static str {
    if cfg!(any(target_os = "android", target_os = "ios")) { "mobile" } else { "desktop" }
}

fn read_song_path(path: &Path) -> Result<SongFile, String> {
    let source = fs::read_to_string(path).map_err(|error| format!("READ_FAILED: {}: {error}", path.display()))?;
    let metadata = fs::metadata(path).map_err(|error| error.to_string())?;
    let modified_at = metadata.modified().ok().and_then(|time| time.duration_since(UNIX_EPOCH).ok()).map(|duration| duration.as_millis() as u64).unwrap_or_default();
    Ok(SongFile {
        path: path.to_string_lossy().into_owned(),
        display_name: path.file_name().and_then(|name| name.to_str()).unwrap_or("song.cho").to_owned(),
        hash: content_hash(&source),
        source,
        modified_at,
    })
}

#[tauri::command]
fn scan_library(root: String) -> Result<Vec<SongFile>, String> {
    let root_path = PathBuf::from(&root);
    if !root_path.is_dir() { return Err("LIBRARY_UNAVAILABLE".into()); }
    let mut songs = Vec::new();
    for entry in WalkDir::new(&root_path).follow_links(false).into_iter().filter_map(Result::ok) {
        if !entry.file_type().is_file() { continue; }
        let extension = entry.path().extension().and_then(|value| value.to_str()).unwrap_or("").to_ascii_lowercase();
        if SUPPORTED_EXTENSIONS.contains(&extension.as_str()) && is_song_path(entry.path()) {
            if let Ok(song) = read_song_path(entry.path()) { songs.push(song); }
        }
    }
    songs.sort_by(|a, b| b.modified_at.cmp(&a.modified_at));
    Ok(songs)
}

#[tauri::command]
fn read_song(path: String) -> Result<serde_json::Value, String> {
    let song = read_song_path(Path::new(&path))?;
    Ok(serde_json::json!({ "source": song.source, "hash": song.hash }))
}

#[tauri::command]
fn read_song_files(paths: Vec<String>) -> Vec<SongFile> {
    paths.iter().filter_map(|path| read_song_path(Path::new(path)).ok()).collect()
}

#[tauri::command]
fn create_song_file(root: String, source: String, title: String) -> Result<SongFile, String> {
    let root_path = PathBuf::from(root);
    fs::create_dir_all(&root_path).map_err(|error| error.to_string())?;
    let sanitized: String = title.chars().map(|character| if "<>:\"/\\|?*".contains(character) { '_' } else { character }).collect();
    let base = if sanitized.trim().is_empty() { "未命名曲譜" } else { sanitized.trim() };
    let mut destination = root_path.join(format!("{base}.cho"));
    let mut suffix = 2;
    while destination.exists() {
        destination = root_path.join(format!("{base} {suffix}.cho"));
        suffix += 1;
    }
    write_song_atomic(destination.to_string_lossy().into_owned(), source, None)?;
    read_song_path(&destination)
}

#[tauri::command]
fn write_song_atomic(path: String, source: String, expected_hash: Option<String>) -> Result<String, String> {
    let destination = PathBuf::from(&path);
    if let Some(expected) = expected_hash {
        if destination.exists() {
            let current = fs::read_to_string(&destination).map_err(|error| error.to_string())?;
            if content_hash(&current) != expected { return Err("FILE_CONFLICT".into()); }
        }
    }
    let parent = destination.parent().ok_or("INVALID_PATH")?;
    fs::create_dir_all(parent).map_err(|error| error.to_string())?;
    let temp_path = parent.join(format!(".{}.{}.tmp", destination.file_name().and_then(|name| name.to_str()).unwrap_or("song"), Uuid::new_v4()));
    let backup_path = parent.join(format!(".{}.backup", destination.file_name().and_then(|name| name.to_str()).unwrap_or("song")));
    {
        let mut file = fs::File::create(&temp_path).map_err(|error| error.to_string())?;
        file.write_all(source.as_bytes()).map_err(|error| error.to_string())?;
        file.sync_all().map_err(|error| error.to_string())?;
    }
    if destination.exists() {
        let _ = fs::remove_file(&backup_path);
        fs::rename(&destination, &backup_path).map_err(|error| error.to_string())?;
    }
    if let Err(error) = fs::rename(&temp_path, &destination) {
        if backup_path.exists() { let _ = fs::rename(&backup_path, &destination); }
        let _ = fs::remove_file(&temp_path);
        return Err(error.to_string());
    }
    let _ = fs::remove_file(&backup_path);
    Ok(content_hash(&source))
}

/// Watches the library folder recursively and emits `library-changed` with the affected song paths.
/// Sync tools (iCloud, Dropbox, OneDrive, Syncthing) surface remote edits as ordinary file changes.
#[tauri::command]
fn watch_library(app: AppHandle, root: String) -> Result<(), String> {
    let root_path = PathBuf::from(&root);
    if !root_path.is_dir() { return Err("LIBRARY_UNAVAILABLE".into()); }
    let emitter = app.clone();
    let watcher = start_watcher(&root_path, move |paths| { let _ = emitter.emit("library-changed", LibraryChange { paths }); })?;
    *app.state::<LibraryWatcher>().0.lock().map_err(|error| error.to_string())? = Some(watcher);
    Ok(())
}

fn start_watcher(root: &Path, on_change: impl Fn(Vec<String>) + Send + 'static) -> Result<RecommendedWatcher, String> {
    // Events carry resolved paths (macOS: /var → /private/var, symlinked folders); report them under
    // the root as the app knows it so they match the paths from scan_library.
    let root_as_known = root.to_path_buf();
    let resolved_root = fs::canonicalize(root).unwrap_or_else(|_| root.to_path_buf());
    let mut watcher = notify::recommended_watcher(move |result: notify::Result<notify::Event>| {
        let Ok(event) = result else { return };
        if matches!(event.kind, EventKind::Access(_)) { return; }
        let paths: Vec<String> = event.paths.iter()
            .filter(|path| is_song_path(path))
            .map(|path| path.strip_prefix(&resolved_root).map(|relative| root_as_known.join(relative)).unwrap_or_else(|_| path.clone()))
            .map(|path| path.to_string_lossy().into_owned())
            .collect();
        if !paths.is_empty() { on_change(paths); }
    }).map_err(|error| error.to_string())?;
    watcher.watch(root, RecursiveMode::Recursive).map_err(|error| error.to_string())?;
    Ok(watcher)
}

#[tauri::command]
fn unwatch_library(app: AppHandle) -> Result<(), String> {
    *app.state::<LibraryWatcher>().0.lock().map_err(|error| error.to_string())? = None;
    Ok(())
}

/// Writes `source` next to `original` as "<name>（衝突副本 <label>）.cho" without touching the original.
#[tauri::command]
fn create_conflict_copy(original: String, source: String, label: String) -> Result<SongFile, String> {
    let original_path = PathBuf::from(&original);
    let parent = original_path.parent().ok_or("INVALID_PATH")?;
    let stem = original_path.file_stem().and_then(|name| name.to_str()).unwrap_or("曲譜");
    let safe_label: String = label.chars().map(|character| if "<>:\"/\\|?*".contains(character) { '-' } else { character }).collect();
    let mut destination = parent.join(format!("{stem}（衝突副本 {safe_label}）.cho"));
    let mut suffix = 2;
    while destination.exists() {
        destination = parent.join(format!("{stem}（衝突副本 {safe_label} {suffix}）.cho"));
        suffix += 1;
    }
    write_song_atomic(destination.to_string_lossy().into_owned(), source, None)?;
    read_song_path(&destination)
}

/// Removes a song file; only used for conflict copies the user chose to discard.
#[tauri::command]
fn delete_song_file(path: String) -> Result<(), String> {
    let target = PathBuf::from(&path);
    if !is_song_path(&target) { return Err("NOT_A_SONG".into()); }
    fs::remove_file(&target).map_err(|error| format!("DELETE_FAILED: {}: {error}", target.display()))
}

/// Queues opened files and tells the webview to collect them with `take_opened_files`.
/// Entries are plain paths on desktop, `file://` URLs on iOS and `content://` URIs on Android.
fn enqueue_opened<R: Runtime>(app: &AppHandle<R>, targets: Vec<String>) {
    if targets.is_empty() { return; }
    if let Ok(mut pending) = app.state::<PendingOpened>().0.lock() { pending.extend(targets); }
    let _ = app.emit("song-opened", ());
}

#[tauri::command]
fn take_opened_files(pending: tauri::State<'_, PendingOpened>) -> Vec<String> {
    pending.0.lock().map(|mut queue| std::mem::take(&mut *queue)).unwrap_or_default()
}

/// Song files among command-line arguments (Windows/Linux pass "Open with" files this way).
/// Skips the executable itself and flags; relative paths resolve against `cwd`.
#[cfg_attr(mobile, allow(dead_code))]
fn song_args(args: impl IntoIterator<Item = String>, cwd: &Path) -> Vec<String> {
    args.into_iter()
        .skip(1)
        .filter(|arg| !arg.starts_with('-'))
        .map(|arg| {
            let path = url::Url::parse(&arg).ok().filter(|url| url.scheme() == "file").and_then(|url| url.to_file_path().ok()).unwrap_or_else(|| PathBuf::from(&arg));
            if path.is_absolute() { path } else { cwd.join(path) }
        })
        .filter(|path| is_song_path(path) && path.is_file())
        .map(|path| path.to_string_lossy().into_owned())
        .collect()
}

/// What `RunEvent::Opened` hands the webview: a path on macOS, the URL itself on mobile, where
/// reading needs the native plugin (security-scoped `file://` on iOS, `content://` on Android).
#[cfg(any(target_os = "macos", target_os = "ios", target_os = "android"))]
fn opened_target(url: &url::Url) -> Option<String> {
    if cfg!(mobile) { return Some(url.to_string()); }
    url.to_file_path().ok().filter(|path| is_song_path(path)).map(|path| path.to_string_lossy().into_owned())
}

fn migrations() -> Vec<Migration> {
    vec![
        Migration {
            version: 1,
            description: "create_personal_songbook",
            kind: MigrationKind::Up,
            sql: include_str!("../migrations/0001_initial.sql"),
        },
        Migration {
            version: 2,
            description: "file_sync_base_source",
            kind: MigrationKind::Up,
            sql: include_str!("../migrations/0002_sync_base.sql"),
        },
    ]
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default();
    // Must be the first plugin: a second launch (Windows/Linux "Open with") hands its arguments
    // to the running app and exits.
    #[cfg(desktop)]
    let builder = builder.plugin(tauri_plugin_single_instance::init(|app, argv, cwd| {
        enqueue_opened(app, song_args(argv, Path::new(&cwd)));
        if let Some(window) = app.get_webview_window("main") {
            let _ = window.unminimize();
            let _ = window.set_focus();
        }
    }));
    builder
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_library_folder::init())
        .manage(LibraryWatcher::default())
        .manage(PendingOpened::default())
        .plugin(tauri_plugin_sql::Builder::default().add_migrations("sqlite:guitar-score.db", migrations()).build())
        .setup(|_app| {
            #[cfg(desktop)]
            enqueue_opened(_app.handle(), song_args(std::env::args(), &std::env::current_dir().unwrap_or_default()));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![runtime_platform, scan_library, read_song, read_song_files, create_song_file, write_song_atomic, watch_library, unwatch_library, create_conflict_copy, delete_song_file, take_opened_files])
        .build(tauri::generate_context!())
        .expect("error while building tauri application")
        .run(|_app, _event| {
            #[cfg(any(target_os = "macos", target_os = "ios", target_os = "android"))]
            if let tauri::RunEvent::Opened { urls } = &_event {
                enqueue_opened(_app, urls.iter().filter_map(opened_target).collect());
            }
        });
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::{sync::mpsc, time::Duration};

    fn temp_library() -> PathBuf {
        let root = std::env::temp_dir().join(format!("tabforge-test-{}", Uuid::new_v4()));
        fs::create_dir_all(&root).unwrap();
        root
    }

    #[test]
    fn only_visible_song_files_count() {
        assert!(is_song_path(Path::new("/songs/夜車.cho")));
        assert!(is_song_path(Path::new("/songs/a.ChordPro")));
        assert!(!is_song_path(Path::new("/songs/.夜車.cho.1234.tmp")));
        assert!(!is_song_path(Path::new("/songs/.夜車.cho.backup")));
        assert!(!is_song_path(Path::new("/songs/.hidden.cho")));
        assert!(!is_song_path(Path::new("/songs/cover.png")));
    }

    #[test]
    fn conflict_copy_sits_next_to_the_original() {
        let root = temp_library();
        let original = root.join("夜車.cho");
        fs::write(&original, "original").unwrap();
        let first = create_conflict_copy(original.to_string_lossy().into(), "mine".into(), "2026-10-07 2305".into()).unwrap();
        let second = create_conflict_copy(original.to_string_lossy().into(), "mine again".into(), "2026-10-07 2305".into()).unwrap();
        assert_eq!(first.display_name, "夜車（衝突副本 2026-10-07 2305）.cho");
        assert_eq!(second.display_name, "夜車（衝突副本 2026-10-07 2305 2）.cho");
        assert_eq!(fs::read_to_string(&original).unwrap(), "original");
        assert_eq!(first.source, "mine");
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn delete_only_removes_song_files() {
        let root = temp_library();
        let song = root.join("copy.cho");
        let other = root.join("notes.md");
        fs::write(&song, "x").unwrap();
        fs::write(&other, "x").unwrap();
        delete_song_file(song.to_string_lossy().into()).unwrap();
        assert!(!song.exists());
        assert!(delete_song_file(other.to_string_lossy().into()).is_err());
        assert!(other.exists());
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn song_args_keep_only_existing_song_files() {
        let root = temp_library();
        fs::write(root.join("夜車.cho"), "x").unwrap();
        fs::write(root.join("notes.md"), "x").unwrap();
        let args = ["tabforge", "--flag", "夜車.cho", "notes.md", "missing.cho"].map(String::from);
        let found = song_args(args, &root);
        assert_eq!(found, vec![root.join("夜車.cho").to_string_lossy().into_owned()]);
        let url = url::Url::from_file_path(root.join("夜車.cho")).unwrap().to_string();
        assert_eq!(song_args(["tabforge".to_string(), url], Path::new("/")).len(), 1);
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn opened_files_queue_until_taken() {
        let pending = PendingOpened::default();
        pending.0.lock().unwrap().extend(["/a.cho".to_string(), "/b.cho".to_string()]);
        let taken = std::mem::take(&mut *pending.0.lock().unwrap());
        assert_eq!(taken, vec!["/a.cho", "/b.cho"]);
        assert!(pending.0.lock().unwrap().is_empty());
    }

    #[test]
    fn watcher_reports_song_writes_and_skips_temp_files() {
        let root = temp_library();
        let (sender, receiver) = mpsc::channel();
        let _watcher = start_watcher(&root, move |paths| { let _ = sender.send(paths); }).unwrap();
        std::thread::sleep(Duration::from_millis(300));
        let song = root.join("新歌.cho");
        write_song_atomic(song.to_string_lossy().into(), "{title: 新歌}".into(), None).unwrap();
        let mut seen = Vec::new();
        while let Ok(paths) = receiver.recv_timeout(Duration::from_secs(3)) {
            seen.extend(paths);
            if seen.iter().any(|path| path.ends_with("新歌.cho")) { break; }
        }
        assert!(seen.iter().any(|path| *path == song.to_string_lossy()), "no event for {}: {seen:?}", song.display());
        assert!(seen.iter().all(|path| !path.ends_with(".tmp") && !path.ends_with(".backup")));
        fs::remove_dir_all(root).unwrap();
    }
}
