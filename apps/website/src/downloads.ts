/** Finding the newest TabForge release on GitHub and the installer each platform should download. */

export const REPO = "j796160836/tabforge";
export const REPO_URL = `https://github.com/${REPO}`;
export const RELEASES_URL = `${REPO_URL}/releases`;
const API_URL = `https://api.github.com/repos/${REPO}/releases?per_page=20`;

export type Platform = "windows" | "macos" | "linux" | "android" | "ios";

export interface Asset { name: string; url: string; }

export interface Downloads {
  /** App version without the tag prefix, e.g. "0.1.0-beta.1"; null when no release could be read. */
  version: string | null;
  prerelease: boolean;
  /** Release page of the app release, or the releases list when there is none. */
  pageUrl: string;
  /** Installers per platform, preferred one first. */
  assets: Partial<Record<Platform, Asset[]>>;
  /** The VS Code extension package, from the newest vscode-v* release. */
  vsix: Asset | null;
}

interface GitHubAsset { name: string; browser_download_url: string; }
interface GitHubRelease { tag_name: string; draft: boolean; prerelease: boolean; html_url: string; assets: GitHubAsset[]; }

export const FALLBACK: Downloads = { version: null, prerelease: false, pageUrl: RELEASES_URL, assets: {}, vsix: null };

/** File-name patterns per platform, in order of preference: an installer before a portable or store bundle. */
const PATTERNS: Record<Exclude<Platform, "ios">, RegExp[]> = {
  windows: [/-setup\.exe$/i, /\.exe$/i, /\.msi$/i],
  macos: [/\.dmg$/i],
  linux: [/\.AppImage$/i, /\.deb$/i, /\.rpm$/i],
  // The .aab is for app stores; a signed APK comes before an unsigned one.
  android: [/^(?!.*unsigned).*\.apk$/i, /\.apk$/i],
};

/** Picks the newest published app and VS Code releases; GitHub lists releases newest first. Pre-releases count. */
export function pickDownloads(releases: readonly GitHubRelease[]): Downloads {
  const published = releases.filter((release) => !release.draft);
  const app = published.find((release) => release.tag_name.startsWith("app-v"));
  const vscode = published.find((release) => release.tag_name.startsWith("vscode-v"));
  const vsixAsset = vscode?.assets.find((asset) => asset.name.endsWith(".vsix"));
  const vsix = vsixAsset ? toAsset(vsixAsset) : null;
  if (!app) return { ...FALLBACK, vsix };
  const assets: Downloads["assets"] = {};
  for (const [platform, patterns] of Object.entries(PATTERNS) as Array<[Platform, RegExp[]]>) {
    const found: Asset[] = [];
    for (const pattern of patterns) {
      for (const asset of app.assets) {
        if (pattern.test(asset.name) && !found.some((item) => item.name === asset.name)) found.push(toAsset(asset));
      }
    }
    if (found.length) assets[platform] = found;
  }
  return { version: app.tag_name.slice("app-v".length), prerelease: app.prerelease, pageUrl: app.html_url, assets, vsix };
}

function toAsset(asset: GitHubAsset): Asset {
  return { name: asset.name, url: asset.browser_download_url };
}

/** Reads the releases from the GitHub API; any failure (offline, rate limit) gives the fallback links. */
export async function fetchDownloads(fetcher: typeof fetch = fetch): Promise<Downloads> {
  try {
    const response = await fetcher(API_URL, { headers: { Accept: "application/vnd.github+json" } });
    if (!response.ok) return FALLBACK;
    const releases = await response.json() as GitHubRelease[];
    return Array.isArray(releases) ? pickDownloads(releases) : FALLBACK;
  } catch {
    return FALLBACK;
  }
}

/** The visitor's platform from the user agent, or null for anything unrecognised. */
export function detectPlatform(userAgent: string, platformHint = ""): Platform | null {
  const ua = `${platformHint} ${userAgent}`;
  if (/android/i.test(ua)) return "android";
  if (/iphone|ipad|ipod/i.test(ua)) return "ios";
  if (/win/i.test(ua)) return "windows";
  if (/mac/i.test(ua)) return "macos";
  if (/linux|x11|cros/i.test(ua)) return "linux";
  return null;
}
