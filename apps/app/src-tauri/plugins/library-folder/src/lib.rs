//! Songbook folder access for mobile.
//!
//! iOS: the folder is picked with `UIDocumentPickerViewController`, remembered as a bookmark and
//! opened with security-scoped access, after which it is an ordinary path that the app's Rust
//! commands read and write. Single files opened from other apps go through `read_text`/`write_text`.
//!
//! Android: the folder is a Storage Access Framework tree (`content://`), which has no file path,
//! so listing, reading, writing, creating and deleting all run natively through `DocumentsContract`.
//!
//! The commands only exist natively; the webview calls them as `plugin:library-folder|<command>`.
//! On desktop the plugin registers nothing — folders there are plain paths.

use tauri::{
    plugin::{Builder, TauriPlugin},
    Runtime,
};

#[cfg(target_os = "ios")]
tauri::ios_plugin_binding!(init_plugin_library_folder);

/// Keeps the native plugin handle alive for the app's lifetime.
#[cfg(mobile)]
#[allow(dead_code)]
struct LibraryFolder<R: Runtime>(tauri::plugin::PluginHandle<R>);

pub fn init<R: Runtime>() -> TauriPlugin<R> {
    Builder::new("library-folder")
        .setup(|_app, _api| {
            #[cfg(target_os = "android")]
            {
                use tauri::Manager;
                let handle = _api.register_android_plugin("com.johnny.tabforge.libraryfolder", "LibraryFolderPlugin")?;
                _app.manage(LibraryFolder(handle));
            }
            #[cfg(target_os = "ios")]
            {
                use tauri::Manager;
                let handle = _api.register_ios_plugin(init_plugin_library_folder)?;
                _app.manage(LibraryFolder(handle));
            }
            Ok(())
        })
        .build()
}
