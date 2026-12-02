import CryptoKit
import Foundation
import SwiftRs
import Tauri
import UIKit
import UniformTypeIdentifiers
import WebKit

struct UriArgs: Decodable {
  let uri: String
}

struct WriteTextArgs: Decodable {
  let uri: String
  let source: String
  var expectedHash: String?
}

struct RootArgs: Decodable {
  let root: String
}

private let bookmarkKey = "tabforge.library-folder.bookmark"
private let songExtensions: Set<String> = ["cho", "chordpro", "crd", "txt"]

private func sha256Hex(_ text: String) -> String {
  SHA256.hash(data: Data(text.utf8)).map { String(format: "%02x", $0) }.joined()
}

/// Turns a `file://` URL string or a bare path into a file URL.
private func fileURL(_ value: String) -> URL {
  if value.hasPrefix("file://"), let url = URL(string: value) { return url }
  return URL(fileURLWithPath: value)
}

class LibraryFolderPlugin: Plugin, UIDocumentPickerDelegate {
  private var pendingPick: Invoke?
  /// The bound folder, kept under security-scoped access while the app runs.
  private var activeFolder: URL?
  /// Single files opened from other apps, kept under access so they can be saved in place.
  private var openedFiles: [String: URL] = [:]

  // MARK: Folder binding

  @objc public func pickFolder(_ invoke: Invoke) {
    DispatchQueue.main.async {
      let picker = UIDocumentPickerViewController(forOpeningContentTypes: [UTType.folder])
      picker.delegate = self
      picker.allowsMultipleSelection = false
      self.pendingPick = invoke
      self.manager.viewController?.present(picker, animated: true, completion: nil)
    }
  }

  public func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
    guard let invoke = pendingPick else { return }
    pendingPick = nil
    guard let url = urls.first else {
      invoke.resolve(["root": nil])
      return
    }
    do {
      let bookmark = try url.bookmarkData(options: [], includingResourceValuesForKeys: nil, relativeTo: nil)
      UserDefaults.standard.set(bookmark, forKey: bookmarkKey)
      invoke.resolve(folderResult(activate(url)))
    } catch {
      invoke.reject("BOOKMARK_FAILED: \(error.localizedDescription)")
    }
  }

  public func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
    pendingPick?.resolve(["root": nil])
    pendingPick = nil
  }

  @objc public func restoreFolder(_ invoke: Invoke) {
    if let active = activeFolder {
      invoke.resolve(folderResult(active))
      return
    }
    guard let bookmark = UserDefaults.standard.data(forKey: bookmarkKey) else {
      invoke.resolve(["root": nil])
      return
    }
    do {
      var stale = false
      let url = try URL(resolvingBookmarkData: bookmark, options: [], relativeTo: nil, bookmarkDataIsStale: &stale)
      let folder = activate(url)
      if stale, let refreshed = try? url.bookmarkData(options: [], includingResourceValuesForKeys: nil, relativeTo: nil) {
        UserDefaults.standard.set(refreshed, forKey: bookmarkKey)
      }
      invoke.resolve(folderResult(folder))
    } catch {
      UserDefaults.standard.removeObject(forKey: bookmarkKey)
      invoke.resolve(["root": nil])
    }
  }

  @objc public func clearFolder(_ invoke: Invoke) {
    activeFolder?.stopAccessingSecurityScopedResource()
    activeFolder = nil
    UserDefaults.standard.removeObject(forKey: bookmarkKey)
    invoke.resolve()
  }

  /// Asks iCloud (or another file provider) to download songs that exist only as placeholders,
  /// so the next scan can read them. Returns how many downloads were started.
  @objc public func prepareFolder(_ invoke: Invoke) throws {
    let args = try invoke.parseArgs(RootArgs.self)
    let root = fileURL(args.root)
    DispatchQueue.global(qos: .userInitiated).async {
      var pending = 0
      let keys: [URLResourceKey] = [.ubiquitousItemDownloadingStatusKey, .isRegularFileKey]
      if let enumerator = FileManager.default.enumerator(at: root, includingPropertiesForKeys: keys, options: []) {
        for case let url as URL in enumerator {
          let name = url.lastPathComponent
          // Placeholders look like ".夜車.cho.icloud".
          if name.hasPrefix("."), name.hasSuffix(".icloud") {
            let original = String(name.dropFirst().dropLast(".icloud".count))
            if songExtensions.contains((original as NSString).pathExtension.lowercased()) {
              let target = url.deletingLastPathComponent().appendingPathComponent(original)
              if (try? FileManager.default.startDownloadingUbiquitousItem(at: target)) != nil { pending += 1 }
            }
            continue
          }
          guard songExtensions.contains(url.pathExtension.lowercased()) else { continue }
          let values = try? url.resourceValues(forKeys: Set(keys))
          if let status = values?.ubiquitousItemDownloadingStatus, status != .current {
            if (try? FileManager.default.startDownloadingUbiquitousItem(at: url)) != nil { pending += 1 }
          }
        }
      }
      invoke.resolve(["pending": pending])
    }
  }

  // MARK: Single files (Open with)

  @objc public func readText(_ invoke: Invoke) throws {
    let args = try invoke.parseArgs(UriArgs.self)
    let url = accessFile(args.uri)
    DispatchQueue.global(qos: .userInitiated).async {
      var coordinatorError: NSError?
      var result: Result<JsonObject, Error> = .failure(NSError(domain: "tabforge", code: 1))
      NSFileCoordinator().coordinate(readingItemAt: url, options: [], error: &coordinatorError) { readURL in
        result = Result {
          let source = try String(contentsOf: readURL, encoding: .utf8)
          let modified = (try? readURL.resourceValues(forKeys: [.contentModificationDateKey]).contentModificationDate) ?? Date()
          return [
            "source": source,
            "hash": sha256Hex(source),
            "displayName": readURL.lastPathComponent,
            "modifiedAt": Int64(modified.timeIntervalSince1970 * 1000),
          ]
        }
      }
      if let error = coordinatorError { return invoke.reject("READ_FAILED: \(error.localizedDescription)") }
      switch result {
      case .success(let value): invoke.resolve(value)
      case .failure(let error): invoke.reject("READ_FAILED: \(error.localizedDescription)")
      }
    }
  }

  @objc public func writeText(_ invoke: Invoke) throws {
    let args = try invoke.parseArgs(WriteTextArgs.self)
    let url = accessFile(args.uri)
    DispatchQueue.global(qos: .userInitiated).async {
      var coordinatorError: NSError?
      var failure: String?
      NSFileCoordinator().coordinate(writingItemAt: url, options: [], error: &coordinatorError) { writeURL in
        do {
          if let expected = args.expectedHash, let current = try? String(contentsOf: writeURL, encoding: .utf8), sha256Hex(current) != expected {
            failure = "FILE_CONFLICT"
            return
          }
          try args.source.write(to: writeURL, atomically: true, encoding: .utf8)
        } catch {
          failure = "WRITE_FAILED: \(error.localizedDescription)"
        }
      }
      if let error = coordinatorError { return invoke.reject("WRITE_FAILED: \(error.localizedDescription)") }
      if let failure = failure { return invoke.reject(failure) }
      invoke.resolve(["hash": sha256Hex(args.source)])
    }
  }

  // MARK: Helpers

  private func activate(_ url: URL) -> URL {
    if let active = activeFolder, active != url { active.stopAccessingSecurityScopedResource() }
    _ = url.startAccessingSecurityScopedResource()
    activeFolder = url
    return url
  }

  private func folderResult(_ url: URL) -> JsonObject {
    let name = (try? url.resourceValues(forKeys: [.localizedNameKey]).localizedName) ?? url.lastPathComponent
    return ["root": url.path, "name": name]
  }

  /// Starts (once) security-scoped access for a file handed over by another app.
  private func accessFile(_ value: String) -> URL {
    if let known = openedFiles[value] { return known }
    let url = fileURL(value)
    if url.startAccessingSecurityScopedResource() { openedFiles[value] = url }
    return url
  }
}

@_cdecl("init_plugin_library_folder")
func initPlugin() -> Plugin {
  return LibraryFolderPlugin()
}
