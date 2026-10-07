use serde::Serialize;
use sha2::{Digest, Sha256};
use std::{fs, io::Write, path::{Path, PathBuf}, time::UNIX_EPOCH};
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

fn content_hash(source: &str) -> String {
    hex::encode(Sha256::digest(source.as_bytes()))
}

#[tauri::command]
fn runtime_platform() -> &'static str {
    if cfg!(any(target_os = "android", target_os = "ios")) { "mobile" } else { "desktop" }
}

fn read_song_path(path: &Path) -> Result<SongFile, String> {
    let source = fs::read_to_string(path).map_err(|error| format!("無法讀取 {}：{error}", path.display()))?;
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
    if !root_path.is_dir() { return Err("曲庫資料夾不存在或無法存取".into()); }
    let mut songs = Vec::new();
    for entry in WalkDir::new(&root_path).follow_links(false).into_iter().filter_map(Result::ok) {
        if !entry.file_type().is_file() { continue; }
        let extension = entry.path().extension().and_then(|value| value.to_str()).unwrap_or("").to_ascii_lowercase();
        if SUPPORTED_EXTENSIONS.contains(&extension.as_str()) {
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
            if content_hash(&current) != expected { return Err("FILE_CONFLICT: 檔案已在其他程式中修改".into()); }
        }
    }
    let parent = destination.parent().ok_or("無效的檔案路徑")?;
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

fn migrations() -> Vec<Migration> {
    vec![Migration {
        version: 1,
        description: "create_personal_songbook",
        kind: MigrationKind::Up,
        sql: include_str!("../migrations/0001_initial.sql"),
    }]
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_sql::Builder::default().add_migrations("sqlite:guitar-score.db", migrations()).build())
        .invoke_handler(tauri::generate_handler![runtime_platform, scan_library, read_song, read_song_files, create_song_file, write_song_atomic])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
