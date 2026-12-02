const COMMANDS: &[&str] = &[
    "pick_folder",
    "restore_folder",
    "clear_folder",
    "prepare_folder",
    "list_songs",
    "read_text",
    "write_text",
    "create_song",
    "delete_song",
];

fn main() {
    tauri_plugin::Builder::new(COMMANDS)
        .android_path("android")
        .ios_path("ios")
        .build();
}
