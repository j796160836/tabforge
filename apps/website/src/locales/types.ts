import type { Platform } from "../downloads";

/** A feature bullet: a short bold lead and the sentence after it. */
export type Point = [lead: string, text: string];

/**
 * Website copy for one language. `en.ts` is the source; every locale fills in the same shape,
 * with arrays of the same length (checked by locales.test.ts). `{name}` marks a placeholder.
 */
export interface SiteMessages {
  meta: { title: string; description: string };
  nav: { demo: string; features: string; download: string; source: string; github: string; toLight: string; toDark: string; skip: string; menu: string };
  hero: {
    tagline: string;
    sub: string;
    noLockIn: string;
    /** {platform}: a name from download.platforms. */
    downloadFor: string;
    download: string;
    tryDemo: string;
    screenshotAlt: string;
  };
  demo: {
    eyebrow: string;
    title: string;
    body: string;
    tabPlay: string;
    tabEdit: string;
    editHint: string;
    reset: string;
    tapHint: string;
    /** Labels inside the demo song: its subtitle and the tip shown as a comment line. */
    songSubtitle: string;
    songTip: string;
  };
  features: {
    eyebrow: string;
    title: string;
    /** Play, Write, Library, Sync, Every screen, in that order. */
    groups: Array<{ title: string; points: Point[] }>;
    alt: { drawer: string; editor: string; phoneLibrary: string; phoneEditor: string; playDark: string };
  };
  files: { eyebrow: string; title: string; body: string; points: Point[] };
  download: {
    eyebrow: string;
    title: string;
    body: string;
    /** {version} */
    latest: string;
    prerelease: string;
    noRelease: string;
    allReleases: string;
    forYou: string;
    get: string;
    otherFormats: string;
    platforms: Record<Platform, string> & { vscode: string };
    notes: Record<Platform, string> & { vscode: string };
    iosAction: string;
    vscodeAction: string;
  };
  source: { eyebrow: string; title: string; body: string; agpl: string; commercial: string; viewSource: string; buildTitle: string };
  footer: { language: string; copyright: string; tagline: string };
}
