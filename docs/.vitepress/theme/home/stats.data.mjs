// The numbers in the home page's stats bar are counted at build time from the directories of the
// Chinese originals, not written by hand.
// The English version matches the Chinese page for page (checked by check-translation.py), so
// counting the Chinese one is enough.
import fs from 'node:fs';
import path from 'node:path';

function walk(dir, depth, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, depth + 1, out);
    else if (e.name.endsWith('.md') && depth > 0) out.push(p);
  }
  return out;
}

export default {
  watch: ['api/**/*.md', 'guides/*.md'],
  load() {
    const src = globalThis.VITEPRESS_CONFIG?.srcDir ?? process.cwd();
    const api = path.join(src, 'api');
    // Classes with member pages: each subdirectory under api/ holds one class's member pages
    const classes = fs.readdirSync(api, { withFileTypes: true }).filter((e) => e.isDirectory()).length;
    const members = walk(api, 0, []).length;
    const guides = fs.readdirSync(path.join(src, 'guides')).filter((f) => f.endsWith('.md') && f !== 'README.md').length;
    return { classes, members, guides, languages: 2 };
  },
};
