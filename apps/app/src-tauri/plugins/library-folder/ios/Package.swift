// swift-tools-version:5.5
import PackageDescription

let package = Package(
  name: "tauri-plugin-library-folder",
  platforms: [
    .iOS(.v15),
  ],
  products: [
    .library(
      name: "tauri-plugin-library-folder",
      type: .static,
      targets: ["tauri-plugin-library-folder"])
  ],
  dependencies: [
    .package(name: "Tauri", path: "../.tauri/tauri-api")
  ],
  targets: [
    .target(
      name: "tauri-plugin-library-folder",
      dependencies: [
        .byName(name: "Tauri")
      ],
      path: "Sources")
  ]
)
