import { describe, expect, it } from "vitest";
import { FALLBACK, RELEASES_URL, detectPlatform, fetchDownloads, pickDownloads } from "./downloads";

const asset = (name: string) => ({ name, browser_download_url: `https://example.test/${name}` });
const release = (tag: string, names: string[], extra: { draft?: boolean; prerelease?: boolean } = {}) => ({
  tag_name: tag, draft: false, prerelease: false, html_url: `https://example.test/${tag}`, assets: names.map(asset), ...extra,
});

const BETA_ASSETS = [
  "TabForge.-0.1.0-beta.1-1.x86_64.rpm",
  "TabForge._0.1.0-beta.1_amd64.AppImage",
  "TabForge._0.1.0-beta.1_amd64.deb",
  "TabForge._0.1.0-beta.1_universal.dmg",
  "TabForge._0.1.0-beta.1_x64-setup.exe",
  "TabForge._0.1.0-beta.1_x64_zh-TW.msi",
  "TabForge._universal.app.tar.gz",
  "TabForge_0.1.0-beta.1_android-universal-unsigned.apk",
  "TabForge_0.1.0-beta.1_android-universal.aab",
];

describe("pickDownloads", () => {
  it("maps the release assets to platforms, installer first", () => {
    const downloads = pickDownloads([release("app-v0.1.0-beta.1", BETA_ASSETS, { prerelease: true })]);
    expect(downloads.version).toBe("0.1.0-beta.1");
    expect(downloads.prerelease).toBe(true);
    expect(downloads.pageUrl).toBe("https://example.test/app-v0.1.0-beta.1");
    expect(downloads.assets.windows?.map((item) => item.name)).toEqual(["TabForge._0.1.0-beta.1_x64-setup.exe", "TabForge._0.1.0-beta.1_x64_zh-TW.msi"]);
    expect(downloads.assets.macos?.map((item) => item.name)).toEqual(["TabForge._0.1.0-beta.1_universal.dmg"]);
    expect(downloads.assets.linux?.map((item) => item.name)).toEqual([
      "TabForge._0.1.0-beta.1_amd64.AppImage", "TabForge._0.1.0-beta.1_amd64.deb", "TabForge.-0.1.0-beta.1-1.x86_64.rpm",
    ]);
    expect(downloads.assets.android?.map((item) => item.name)).toEqual(["TabForge_0.1.0-beta.1_android-universal-unsigned.apk"]);
    expect(downloads.assets.ios).toBeUndefined();
  });

  it("prefers a signed APK and never offers the store bundle", () => {
    const downloads = pickDownloads([release("app-v1.0.0", ["a-unsigned.apk", "a.apk", "a.aab"])]);
    expect(downloads.assets.android?.map((item) => item.name)).toEqual(["a.apk", "a-unsigned.apk"]);
  });

  it("skips drafts and takes the newest app release, ignoring extension releases", () => {
    const downloads = pickDownloads([
      release("app-v0.3.0", ["new.dmg"], { draft: true }),
      release("vscode-v0.2.0", ["tabforge-0.2.0.vsix"]),
      release("app-v0.2.0", ["mid.dmg"]),
      release("app-v0.1.0", ["old.dmg"]),
    ]);
    expect(downloads.version).toBe("0.2.0");
    expect(downloads.prerelease).toBe(false);
    expect(downloads.assets.macos?.[0].name).toBe("mid.dmg");
    expect(downloads.vsix?.name).toBe("tabforge-0.2.0.vsix");
  });

  it("falls back to the releases page when nothing is published", () => {
    expect(pickDownloads([release("app-v0.1.0", ["a.dmg"], { draft: true })])).toEqual(FALLBACK);
    expect(FALLBACK.pageUrl).toBe(RELEASES_URL);
  });
});

describe("fetchDownloads", () => {
  it("falls back on an HTTP error, a thrown error, or an unexpected body", async () => {
    expect(await fetchDownloads(async () => new Response("rate limited", { status: 403 }))).toEqual(FALLBACK);
    expect(await fetchDownloads(async () => { throw new TypeError("offline"); })).toEqual(FALLBACK);
    expect(await fetchDownloads(async () => Response.json({ message: "?" }))).toEqual(FALLBACK);
  });

  it("parses a successful response", async () => {
    const downloads = await fetchDownloads(async () => Response.json([release("app-v1.0.0", ["x.dmg"])]));
    expect(downloads.version).toBe("1.0.0");
  });
});

describe("detectPlatform", () => {
  it.each([
    ["Mozilla/5.0 (Windows NT 10.0; Win64; x64)", "windows"],
    ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", "macos"],
    ["Mozilla/5.0 (X11; Linux x86_64)", "linux"],
    ["Mozilla/5.0 (Linux; Android 14; Pixel 8)", "android"],
    ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)", "ios"],
    ["Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X)", "ios"],
    ["curl/8.0", null],
  ])("%s → %s", (userAgent, platform) => {
    expect(detectPlatform(userAgent)).toBe(platform);
  });
});
