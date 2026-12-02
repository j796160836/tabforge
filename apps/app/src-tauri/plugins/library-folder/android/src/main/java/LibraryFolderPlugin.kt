package com.johnny.tabforge.libraryfolder

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.database.Cursor
import android.net.Uri
import android.os.Build
import android.provider.DocumentsContract
import androidx.activity.result.ActivityResult
import app.tauri.annotation.ActivityCallback
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSArray
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin
import java.security.MessageDigest
import kotlin.concurrent.thread

@InvokeArg
class RootArgs {
  lateinit var root: String
}

@InvokeArg
class UriArgs {
  lateinit var uri: String
}

@InvokeArg
class WriteTextArgs {
  lateinit var uri: String
  lateinit var source: String
  var expectedHash: String? = null
}

@InvokeArg
class CreateSongArgs {
  lateinit var root: String
  lateinit var title: String
  lateinit var source: String
  /** A song in the folder the new file should sit next to (conflict copies). */
  var sibling: String? = null
}

private const val PREFS = "tabforge.library-folder"
private const val TREE_KEY = "tree-uri"
private val SONG_EXTENSIONS = setOf("cho", "chordpro", "crd", "txt")
private const val RW_FLAGS = Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION

private fun sha256Hex(text: String): String =
  MessageDigest.getInstance("SHA-256").digest(text.toByteArray(Charsets.UTF_8)).joinToString("") { "%02x".format(it) }

private fun isSongName(name: String): Boolean =
  !name.startsWith(".") && SONG_EXTENSIONS.contains(name.substringAfterLast('.', "").lowercase())

private fun sanitize(title: String): String {
  val safe = title.map { if ("<>:\"/\\|?*".contains(it) || it.code < 0x20) '_' else it }.joinToString("").trim().trimEnd('.', ' ')
  return (if (safe.isEmpty()) "未命名曲譜" else safe).take(80)
}

/**
 * Songbook folder on Android, backed by a Storage Access Framework tree. Every path is a
 * `content://` document URI, so all file work happens here rather than in Rust.
 */
@TauriPlugin
class LibraryFolderPlugin(private val activity: Activity) : Plugin(activity) {
  private val prefs get() = activity.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
  private val resolver get() = activity.contentResolver

  // ---- Folder binding ----

  @Command
  fun pickFolder(invoke: Invoke) {
    val intent = Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).apply {
      addFlags(RW_FLAGS or Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
    }
    startActivityForResult(invoke, intent, "folderPicked")
  }

  @ActivityCallback
  fun folderPicked(invoke: Invoke, result: ActivityResult) {
    val tree = result.data?.data
    if (result.resultCode != Activity.RESULT_OK || tree == null) {
      invoke.resolve(JSObject().apply { put("root", null) })
      return
    }
    try {
      resolver.takePersistableUriPermission(tree, RW_FLAGS)
      prefs.getString(TREE_KEY, null)?.let { previous ->
        if (previous != tree.toString()) releaseTree(Uri.parse(previous))
      }
      prefs.edit().putString(TREE_KEY, tree.toString()).apply()
      invoke.resolve(folderResult(tree))
    } catch (error: Exception) {
      invoke.reject("PERMISSION_FAILED: ${error.message}")
    }
  }

  @Command
  fun restoreFolder(invoke: Invoke) {
    val stored = prefs.getString(TREE_KEY, null)
    val tree = stored?.let(Uri::parse)
    val granted = tree != null && resolver.persistedUriPermissions.any { it.uri == tree && it.isReadPermission && it.isWritePermission }
    if (tree == null || !granted) {
      if (stored != null) prefs.edit().remove(TREE_KEY).apply()
      invoke.resolve(JSObject().apply { put("root", null) })
      return
    }
    invoke.resolve(folderResult(tree))
  }

  @Command
  fun clearFolder(invoke: Invoke) {
    prefs.getString(TREE_KEY, null)?.let { releaseTree(Uri.parse(it)) }
    prefs.edit().remove(TREE_KEY).apply()
    invoke.resolve()
  }

  /** Cloud placeholders are an iOS concern; providers here download on open. */
  @Command
  fun prepareFolder(invoke: Invoke) {
    invoke.resolve(JSObject().apply { put("pending", 0) })
  }

  // ---- Songs ----

  @Command
  fun listSongs(invoke: Invoke) {
    val args = invoke.parseArgs(RootArgs::class.java)
    background(invoke) {
      val tree = Uri.parse(args.root)
      val songs = JSArray()
      collectSongs(tree, DocumentsContract.getTreeDocumentId(tree), songs)
      JSObject().apply { put("songs", songs) }
    }
  }

  @Command
  fun readText(invoke: Invoke) {
    val args = invoke.parseArgs(UriArgs::class.java)
    background(invoke) {
      val uri = Uri.parse(args.uri)
      songObject(uri, queryName(uri) ?: uri.lastPathSegment ?: "song.cho", queryModified(uri))
    }
  }

  @Command
  fun writeText(invoke: Invoke) {
    val args = invoke.parseArgs(WriteTextArgs::class.java)
    background(invoke) {
      val uri = Uri.parse(args.uri)
      args.expectedHash?.let { expected ->
        val current = runCatching { read(uri) }.getOrNull()
        if (current != null && sha256Hex(current) != expected) throw IllegalStateException("FILE_CONFLICT")
      }
      // "wt" truncates; providers that cannot truncate (some cloud ones) reject it, so fall back to "w".
      val stream = runCatching { resolver.openOutputStream(uri, "wt") }.getOrNull() ?: resolver.openOutputStream(uri, "w")
        ?: throw IllegalStateException("WRITE_FAILED")
      stream.use { it.write(args.source.toByteArray(Charsets.UTF_8)) }
      JSObject().apply { put("hash", sha256Hex(args.source)) }
    }
  }

  @Command
  fun createSong(invoke: Invoke) {
    val args = invoke.parseArgs(CreateSongArgs::class.java)
    background(invoke) {
      val tree = Uri.parse(args.root)
      val parentId = args.sibling?.let { parentDocumentId(Uri.parse(it)) } ?: DocumentsContract.getTreeDocumentId(tree)
      val parent = DocumentsContract.buildDocumentUriUsingTree(tree, parentId)
      val existing = childNames(tree, parentId)
      val base = sanitize(args.title)
      var name = "$base.cho"
      var suffix = 2
      while (existing.contains(name)) name = "$base ${suffix++}.cho"
      // A neutral MIME type keeps providers from appending their own extension.
      val created = DocumentsContract.createDocument(resolver, parent, "application/octet-stream", name)
        ?: throw IllegalStateException("CREATE_FAILED")
      resolver.openOutputStream(created, "w")?.use { it.write(args.source.toByteArray(Charsets.UTF_8)) }
        ?: throw IllegalStateException("WRITE_FAILED")
      songObject(created, queryName(created) ?: name, queryModified(created), args.source)
    }
  }

  @Command
  fun deleteSong(invoke: Invoke) {
    val args = invoke.parseArgs(UriArgs::class.java)
    background(invoke) {
      val uri = Uri.parse(args.uri)
      val name = queryName(uri) ?: ""
      if (!isSongName(name)) throw IllegalStateException("NOT_A_SONG")
      if (!DocumentsContract.deleteDocument(resolver, uri)) throw IllegalStateException("DELETE_FAILED: $name")
      JSObject()
    }
  }

  // ---- Helpers ----

  private fun background(invoke: Invoke, work: () -> JSObject) {
    thread {
      try {
        invoke.resolve(work())
      } catch (error: Exception) {
        invoke.reject(error.message ?: error.toString())
      }
    }
  }

  private fun releaseTree(tree: Uri) {
    runCatching { resolver.releasePersistableUriPermission(tree, RW_FLAGS) }
  }

  private fun folderResult(tree: Uri): JSObject {
    val document = DocumentsContract.buildDocumentUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree))
    return JSObject().apply {
      put("root", tree.toString())
      put("name", queryName(document) ?: tree.lastPathSegment ?: "")
    }
  }

  private fun collectSongs(tree: Uri, parentId: String, out: JSArray) {
    val children = DocumentsContract.buildChildDocumentsUriUsingTree(tree, parentId)
    val columns = arrayOf(
      DocumentsContract.Document.COLUMN_DOCUMENT_ID,
      DocumentsContract.Document.COLUMN_DISPLAY_NAME,
      DocumentsContract.Document.COLUMN_MIME_TYPE,
      DocumentsContract.Document.COLUMN_LAST_MODIFIED,
    )
    val folders = mutableListOf<String>()
    resolver.query(children, columns, null, null, null)?.use { cursor ->
      while (cursor.moveToNext()) {
        val id = cursor.getString(0)
        val name = cursor.getString(1) ?: continue
        if (cursor.getString(2) == DocumentsContract.Document.MIME_TYPE_DIR) {
          if (!name.startsWith(".")) folders.add(id)
          continue
        }
        if (!isSongName(name)) continue
        val uri = DocumentsContract.buildDocumentUriUsingTree(tree, id)
        val modified = if (cursor.isNull(3)) 0L else cursor.getLong(3)
        runCatching { songObject(uri, name, modified) }.getOrNull()?.let { out.put(it) }
      }
    }
    folders.forEach { collectSongs(tree, it, out) }
  }

  private fun childNames(tree: Uri, parentId: String): Set<String> {
    val names = mutableSetOf<String>()
    val children = DocumentsContract.buildChildDocumentsUriUsingTree(tree, parentId)
    resolver.query(children, arrayOf(DocumentsContract.Document.COLUMN_DISPLAY_NAME), null, null, null)?.use { cursor ->
      while (cursor.moveToNext()) cursor.getString(0)?.let { names.add(it) }
    }
    return names
  }

  /** The folder holding `document` inside its tree, or null when the provider cannot tell. */
  private fun parentDocumentId(document: Uri): String? {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return null
    return runCatching {
      val path = DocumentsContract.findDocumentPath(resolver, document)?.path
      if (path != null && path.size >= 2) path[path.size - 2] else null
    }.getOrNull()
  }

  private fun songObject(uri: Uri, name: String, modifiedAt: Long, known: String? = null): JSObject {
    val source = known ?: read(uri)
    return JSObject().apply {
      put("uri", uri.toString())
      put("displayName", name)
      put("source", source)
      put("hash", sha256Hex(source))
      put("modifiedAt", if (modifiedAt > 0) modifiedAt else System.currentTimeMillis())
    }
  }

  private fun read(uri: Uri): String =
    resolver.openInputStream(uri)?.use { it.readBytes().toString(Charsets.UTF_8) } ?: throw IllegalStateException("READ_FAILED")

  private fun queryName(uri: Uri): String? =
    queryColumn(uri, DocumentsContract.Document.COLUMN_DISPLAY_NAME) { cursor -> cursor.getString(0) }

  private fun queryModified(uri: Uri): Long =
    queryColumn(uri, DocumentsContract.Document.COLUMN_LAST_MODIFIED) { cursor -> if (cursor.isNull(0)) 0L else cursor.getLong(0) } ?: 0L

  private fun <T> queryColumn(uri: Uri, column: String, read: (Cursor) -> T?): T? = runCatching {
    resolver.query(uri, arrayOf(column), null, null, null)?.use { cursor -> if (cursor.moveToFirst()) read(cursor) else null }
  }.getOrNull()
}
