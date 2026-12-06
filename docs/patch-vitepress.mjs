// Patches VitePress after install (npm runs it as postinstall).
//
// Local search puts each page into one index per language, picking the language from the page's
// path. VitePress 1.6.4 uses the source path there, not the path after `rewrites`. Our sources are
// docs/ios/… (Chinese) and docs/en/ios/… (English), rewritten to zh/… and /…, so every page landed
// in the English index: Chinese search found nothing, and English search also returned Chinese
// pages. The patch makes it use the rewritten path, which is also what the page's URL is built
// from.
//
// It fails when it finds neither the original line nor the patched one, so a VitePress upgrade
// that changes this code stops the install instead of silently bringing the bug back.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'node_modules/vitepress/dist/node');
const ORIGINAL = 'const locale = getLocaleForPath(siteConfig.site, page);';
const PATCHED = 'const locale = getLocaleForPath(siteConfig.site, siteConfig.rewrites.map[page] || page);';

const files = fs.readdirSync(dir).filter((f) => f.endsWith('.js')).map((f) => path.join(dir, f));
const hits = files.filter((f) => {
  const s = fs.readFileSync(f, 'utf8');
  return s.includes(ORIGINAL) || s.includes(PATCHED);
});
if (hits.length !== 1) {
  console.error(`patch-vitepress: expected the search index's language line in one file under ${dir}, found ${hits.length}. Check whether VitePress still needs this patch`);
  process.exit(1);
}
const s = fs.readFileSync(hits[0], 'utf8');
if (s.includes(ORIGINAL)) {
  fs.writeFileSync(hits[0], s.replace(ORIGINAL, PATCHED));
  console.log(`patch-vitepress: patched ${path.basename(hits[0])}`);
} else {
  console.log('patch-vitepress: already patched');
}
