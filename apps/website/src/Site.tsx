import { useEffect, useState } from "react";
import { LOCALES, type Locale } from "@tabforge/core/i18n";
import { Demo } from "./Demo";
import { FALLBACK, REPO_URL, detectPlatform, fetchDownloads, type Downloads, type Platform } from "./downloads";
import { MESSAGES, format, type Point } from "./locales";
import icon from "../../app/src-tauri/icons/128x128@2x.png";
import playLight from "../../../docs/images/play-light.png";
import playDark from "../../../docs/images/play-dark.png";
import chordDrawer from "../../../docs/images/chord-drawer.png";
import editor from "../../../docs/images/editor.png";
import phoneLibrary from "../../../docs/images/phone-library-light.png";
import phoneEditor from "../../../docs/images/phone-editor-dark.png";

const BASE = import.meta.env.BASE_URL;
const PLATFORMS: Platform[] = ["windows", "macos", "linux", "android", "ios"];
const LICENSE_URL = `${REPO_URL}/blob/main/LICENSE`;
const LICENSING_URL = `${REPO_URL}/blob/main/LICENSING.md`;
const BUILD_URL = `${REPO_URL}#building-from-source`;
const SAMPLE = `{title: Harbor Lights}
{key: G}
{capo: 0}

{start_of_chorus}
[C]Harbor lights, [D]carry me home
[Bm7]Every line I [Em]write is my own
{end_of_chorus}`;

export function localeUrl(locale: Locale) {
  return `${BASE}${locale}/`;
}

export function Site({ locale }: { locale: Locale }) {
  const copy = MESSAGES[locale];
  const [downloads, setDownloads] = useState<Downloads>(FALLBACK);
  const [platform, setPlatform] = useState<Platform | null>(null);
  const [dark, setDark] = useState<boolean | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const hints = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData;
    setPlatform(detectPlatform(navigator.userAgent, hints?.platform));
    setDark(document.documentElement.dataset.theme === "dark");
    let live = true;
    void fetchDownloads().then((result) => { if (live) setDownloads(result); });
    return () => { live = false; };
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.dataset.theme = next ? "dark" : "light";
    try { localStorage.setItem("tabforge.site.theme", next ? "dark" : "light"); } catch { /* preference only */ }
  };

  const primary = platform && platform !== "ios" ? downloads.assets[platform]?.[0] : undefined;
  const heroHref = primary?.url ?? "#download";
  const heroLabel = platform ? format(copy.hero.downloadFor, { platform: copy.download.platforms[platform] }) : copy.hero.download;

  return (
    <>
      <a className="skip-link" href="#main">{copy.nav.skip}</a>
      <nav className="site-nav">
        <a className="brand" href={localeUrl(locale)}>
          <img src={icon} alt="" width="28" height="28" />
          <span>TabForge <span className="brand-han">譜匠</span></span>
        </a>
        <div id="nav-links" className={`nav-links${menuOpen ? " open" : ""}`} onClick={() => setMenuOpen(false)}>
          <a href="#demo">{copy.nav.demo}</a>
          <a href="#features">{copy.nav.features}</a>
          <a href="#download">{copy.nav.download}</a>
          <a href={REPO_URL} rel="noopener">{copy.nav.github}</a>
        </div>
        <LanguageMenu locale={locale} label={copy.footer.language} />
        <button className="theme-toggle" onClick={toggleTheme} aria-label={dark ? copy.nav.toLight : copy.nav.toDark} title={dark ? copy.nav.toLight : copy.nav.toDark}>
          <span aria-hidden="true">{dark ? "☀" : "☾"}</span>
        </button>
        <button className="menu-toggle" aria-expanded={menuOpen} aria-controls="nav-links" aria-label={copy.nav.menu} onClick={() => setMenuOpen((open) => !open)}>
          <span aria-hidden="true" />
        </button>
      </nav>

      <main id="main">
        <header className="hero">
          <div className="hero-copy">
            <img className="hero-icon" src={icon} alt="" width="88" height="88" />
            <h1>TabForge <span className="brand-han">譜匠</span></h1>
            <p className="tagline">{copy.hero.tagline}</p>
            <p className="sub">{copy.hero.sub} <strong>{copy.hero.noLockIn}</strong></p>
            <div className="hero-actions">
              <a className="button primary" href={heroHref}>{heroLabel}</a>
              <a className="button" href="#demo">{copy.hero.tryDemo}</a>
            </div>
            <p className="release-line">
              {downloads.version
                ? <>{format(copy.download.latest, { version: downloads.version })}{downloads.prerelease && <span className="badge">{copy.download.prerelease}</span>}</>
                : <a href={downloads.pageUrl}>{copy.download.noRelease}</a>}
            </p>
          </div>
          <figure className="hero-shot">
            <picture className="only-light">
              <source media="(max-width: 720px)" srcSet={phoneLibrary} width="647" height="1400" />
              <img src={playLight} alt={copy.hero.screenshotAlt} width="1600" height="1000" />
            </picture>
            <picture className="only-dark">
              <source media="(max-width: 720px)" srcSet={phoneEditor} width="647" height="1400" />
              <img src={playDark} alt={copy.hero.screenshotAlt} width="1600" height="1000" />
            </picture>
          </figure>
        </header>

        <section id="demo" className="section demo-section">
          <SectionHead eyebrow={copy.demo.eyebrow} title={copy.demo.title} body={copy.demo.body} />
          <Demo locale={locale} copy={copy.demo} />
        </section>

        <section id="features" className="section">
          <SectionHead eyebrow={copy.features.eyebrow} title={copy.features.title} />
          <div className="feature-row">
            <FeatureGroup title={copy.features.groups[0].title} points={copy.features.groups[0].points} />
            <Shot src={chordDrawer} alt={copy.features.alt.drawer} />
          </div>
          <div className="feature-row reverse">
            <FeatureGroup title={copy.features.groups[1].title} points={copy.features.groups[1].points} />
            <Shot src={editor} alt={copy.features.alt.editor} />
          </div>
          <div className="feature-grid">
            {copy.features.groups.slice(2).map((group) => <FeatureGroup key={group.title} title={group.title} points={group.points} />)}
          </div>
          <div className="phones">
            <Shot src={phoneLibrary} alt={copy.features.alt.phoneLibrary} />
            <Shot src={playDark} alt={copy.features.alt.playDark} wide />
            <Shot src={phoneEditor} alt={copy.features.alt.phoneEditor} />
          </div>
        </section>

        <section id="files" className="section files">
          <div className="files-copy">
            <SectionHead eyebrow={copy.files.eyebrow} title={copy.files.title} body={copy.files.body} />
            <Points points={copy.files.points} />
          </div>
          <pre className="file-sample" dir="ltr" aria-label="harbor-lights.cho"><span className="file-name">harbor-lights.cho</span>{highlight(SAMPLE)}</pre>
        </section>

        <section id="download" className="section">
          <SectionHead eyebrow={copy.download.eyebrow} title={copy.download.title} body={copy.download.body} />
          <p className="release-line center">
            {downloads.version && <>{format(copy.download.latest, { version: downloads.version })}{downloads.prerelease && <span className="badge">{copy.download.prerelease}</span>} · </>}
            <a href={downloads.pageUrl}>{copy.download.allReleases}</a>
          </p>
          <div className="download-grid">
            {PLATFORMS.map((item) => {
              const assets = downloads.assets[item] ?? [];
              const href = item === "ios" ? BUILD_URL : assets[0]?.url ?? downloads.pageUrl;
              return (
                <article key={item} className={`download-card${item === platform ? " current" : ""}`}>
                  {item === platform && <span className="badge">{copy.download.forYou}</span>}
                  <h3>{copy.download.platforms[item]}</h3>
                  <p>{copy.download.notes[item]}</p>
                  <a className={`button${item === platform ? " primary" : ""}`} href={href}>{item === "ios" ? copy.download.iosAction : copy.download.get}</a>
                  {assets.length > 1 && (
                    <details>
                      <summary>{copy.download.otherFormats}</summary>
                      <ul>{assets.slice(1).map((asset) => <li key={asset.name}><a href={asset.url}>{asset.name}</a></li>)}</ul>
                    </details>
                  )}
                </article>
              );
            })}
            <article className="download-card">
              <h3>{copy.download.platforms.vscode}</h3>
              <p>{copy.download.notes.vscode}</p>
              <a className="button" href={downloads.vsix?.url ?? `${REPO_URL}/tree/main/apps/vscode`}>{copy.download.vscodeAction}</a>
            </article>
          </div>
        </section>

        <section id="source" className="section source">
          <SectionHead eyebrow={copy.source.eyebrow} title={copy.source.title} body={copy.source.body} />
          <p className="license">
            <a href={LICENSE_URL}>{copy.source.agpl}</a> <a href={LICENSING_URL}>{copy.source.commercial}</a>
          </p>
          <div className="hero-actions center">
            <a className="button primary" href={REPO_URL}>{copy.source.viewSource}</a>
          </div>
          <h3>{copy.source.buildTitle}</h3>
          <pre className="terminal" dir="ltr">{`git clone ${REPO_URL}.git
cd tabforge
npm install
npm run dev        # in the browser, no Rust needed
npm run tauri dev  # the native app (Rust stable toolchain)`}</pre>
        </section>
      </main>

      <footer className="site-footer">
        <div>
          <a className="brand" href={localeUrl(locale)}><img src={icon} alt="" width="24" height="24" /><span>TabForge <span className="brand-han">譜匠</span></span></a>
          <p>{copy.footer.tagline}</p>
          <p className="muted">{copy.footer.copyright} · <a href={LICENSE_URL}>AGPL-3.0</a> · <a href={REPO_URL}>GitHub</a></p>
        </div>
        <nav aria-label={copy.footer.language} className="footer-languages">
          {LOCALES.map((item) => (
            <a key={item.code} href={localeUrl(item.code)} hrefLang={item.code} lang={item.code} aria-current={item.code === locale ? "page" : undefined}>{item.name}</a>
          ))}
        </nav>
      </footer>
    </>
  );
}

function SectionHead({ eyebrow, title, body }: { eyebrow: string; title: string; body?: string }) {
  return (
    <div className="section-head">
      <div className="eyebrow">{eyebrow}</div>
      <h2>{title}</h2>
      {body && <p>{body}</p>}
    </div>
  );
}

function FeatureGroup({ title, points }: { title: string; points: Point[] }) {
  return (
    <div className="feature-group">
      <h3>{title}</h3>
      <Points points={points} />
    </div>
  );
}

function Points({ points }: { points: Point[] }) {
  return <ul className="points">{points.map(([lead, text]) => <li key={lead}><strong>{lead}</strong> {text}</li>)}</ul>;
}

function Shot({ src, alt, wide = false }: { src: string; alt: string; wide?: boolean }) {
  return <figure className={`shot${wide ? " wide" : ""}`}><img src={src} alt={alt} loading="lazy" /></figure>;
}

function LanguageMenu({ locale, label }: { locale: Locale; label: string }) {
  const current = LOCALES.find((item) => item.code === locale)!;
  return (
    <details className="language-menu">
      <summary aria-label={label} title={label}><span aria-hidden="true">文A</span> <span className="language-name">{current.name}</span></summary>
      <ul>
        {LOCALES.map((item) => (
          <li key={item.code}><a href={localeUrl(item.code)} hrefLang={item.code} lang={item.code} aria-current={item.code === locale ? "page" : undefined}>{item.name}</a></li>
        ))}
      </ul>
    </details>
  );
}

/** Colors ChordPro directives and chords in the sample file. */
function highlight(source: string) {
  return source.split("\n").map((line, index) => (
    <span key={index} className="code-line">
      {line.split(/(\{[^}]*\}|\[[^\]]*\])/).map((part, partIndex) =>
        part.startsWith("{") ? <span key={partIndex} className="tok-directive">{part}</span>
          : part.startsWith("[") ? <span key={partIndex} className="tok-chord">{part}</span>
            : part)}
      {"\n"}
    </span>
  ));
}
