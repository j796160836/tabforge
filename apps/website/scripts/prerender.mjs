// Turns the client build into one static page per language, after `vite build` and the SSR build:
//   dist/<locale>/index.html  the full page, prerendered and then hydrated
//   dist/index.html           picks a language from the browser and redirects there
//   dist/404.html             the same redirect, for mistyped paths on GitHub Pages
import { readFile, writeFile, mkdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const ssrDir = join(root, "dist-ssr");
const { render, LOCALES, SITE_ORIGIN } = await import(join(ssrDir, "entry-server.js"));
const template = await readFile(join(dist, "index.html"), "utf8");
const base = "/tabforge/";

for (const { code } of LOCALES) {
  const { html, head, lang, dir } = render(code);
  const page = template
    .replace('<html lang="en">', `<html lang="${lang}" dir="${dir}">`)
    .replace("<!--app-head-->", head)
    .replace("<!--app-html-->", html);
  if (page.includes("<!--app-")) throw new Error(`Placeholder left in the ${code} page`);
  await mkdir(join(dist, code), { recursive: true });
  await writeFile(join(dist, code, "index.html"), page);
}

// The language picker: same rules as the app (matchLocale in @tabforge/core/i18n), inlined so it runs before anything loads.
const codes = JSON.stringify(LOCALES.map((locale) => locale.code));
const links = LOCALES.map(({ code, name }) => `<li><a href="${base}${code}/" hreflang="${code}" lang="${code}">${name}</a></li>`).join("\n      ");
const alternates = LOCALES.map(({ code }) => `<link rel="alternate" hreflang="${code}" href="${SITE_ORIGIN}${base}${code}/" />`).join("\n    ");
const redirect = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>TabForge 譜匠</title>
    <meta name="description" content="Your guitar songbook, as plain-text files you own. A file-first, fully offline ChordPro editor and viewer." />
    <link rel="icon" type="image/png" href="${base}favicon.png" />
    ${alternates}
    <link rel="alternate" hreflang="x-default" href="${SITE_ORIGIN}${base}en/" />
    <script>
      (function () {
        var codes = ${codes};
        function match(tags) {
          for (var i = 0; i < tags.length; i++) {
            var lower = String(tags[i]).toLowerCase(), language = lower.split(/[-_]/)[0];
            if (language === "zh") return /hant|[-_](tw|hk|mo)\\b/.test(lower) ? "zh-Hant" : "zh-Hans";
            if (language === "pt") return "pt-BR";
            if (codes.indexOf(language) >= 0) return language;
          }
          return "en";
        }
        var tags = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || "en"];
        location.replace("${base}" + match(tags) + "/" + location.hash);
      })();
    </script>
    <style>body{font:16px/1.6 system-ui,sans-serif;max-width:420px;margin:15vh auto;padding:0 20px;color:#20201e;background:#f6f4ef}a{color:#b94c27}</style>
  </head>
  <body>
    <h1>TabForge 譜匠</h1>
    <ul>
      ${links}
    </ul>
  </body>
</html>
`;
await writeFile(join(dist, "index.html"), redirect);
await writeFile(join(dist, "404.html"), redirect);
await rm(ssrDir, { recursive: true, force: true });
console.log(`Prerendered ${LOCALES.length} languages into ${dist}`);
