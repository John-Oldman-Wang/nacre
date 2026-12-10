// Dumps the screen structure once on the connected Android phone (uiautomator dump) and parses it
// into a list of nodes.
// Used by the test server's /ui (scripts/test-server.mjs): the accessibility step uses it to look
// at the native screen reader tree: the names the screen reader reads, the subtrees it skips, the
// class name it takes the role from, whether the node can be checked and is, whether it is selected,
// and whether it can be clicked, long-clicked and scrolled.
// --compressed keeps only the nodes the screen reader can see (unimportant ones and those hidden by
// noHideDescendants are left out).
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

/** @param {string} s */
function decode(s) {
  return s.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g, (_, e) => {
    if (e.startsWith('#x')) return String.fromCodePoint(parseInt(e.slice(2), 16));
    if (e.startsWith('#')) return String.fromCodePoint(Number(e.slice(1)));
    return entities[e];
  });
}

/**
 * The XML written by uiautomator dump → a list of nodes, in document order (parents before
 * children)
 * @param {string} xml
 * @returns {{ text: string, contentDesc: string, className: string, checkable: boolean, checked: boolean,
 *   clickable: boolean, longClickable: boolean, scrollable: boolean, selected: boolean, bounds: number[] }[]}
 */
export function parseUiDump(xml) {
  if (!/<hierarchy[\s>]/.test(xml)) {
    throw new Error('not a uiautomator dump: ' + JSON.stringify(xml.slice(0, 80)));
  }
  const nodes = [];
  for (const tag of xml.matchAll(/<node\b([^>]*?)\/?>/g)) {
    /** @type {Record<string, string>} */
    const attrs = {};
    for (const a of tag[1].matchAll(/([\w-]+)="([^"]*)"/g)) attrs[a[1]] = decode(a[2]);
    nodes.push({
      text: attrs.text ?? '',
      contentDesc: attrs['content-desc'] ?? '',
      className: attrs.class ?? '',
      checkable: attrs.checkable === 'true',
      checked: attrs.checked === 'true',
      clickable: attrs.clickable === 'true',
      longClickable: attrs['long-clickable'] === 'true',
      scrollable: attrs.scrollable === 'true',
      selected: attrs.selected === 'true',
      bounds: (attrs.bounds ?? '').match(/-?\d+/g)?.map(Number) ?? [],
    });
  }
  return nodes;
}

let serial = 0;

/**
 * Dumps once. When the App is busy uiautomator may not get an idle UI and fail to write: try again
 * after a second, at most 5 times
 * @param {string} adb Path to adb
 * @param {{ compressed: boolean }} options
 */
export async function dumpUi(adb, { compressed }) {
  const run = (args) => execFileAsync(adb, args, { timeout: 30000, maxBuffer: 16 << 20 });
  const remote = '/data/local/tmp/nacre-ui-' + process.pid + '-' + (++serial) + '.xml';
  let last = null;
  try {
    for (let attempt = 0; attempt < 5; attempt++) {
      if (attempt > 0) await sleep(1000);
      try {
        await run(['shell', 'rm', '-f', remote]);
        await run(['shell', 'uiautomator', 'dump', ...(compressed ? ['--compressed'] : []), remote]);
        const { stdout } = await run(['exec-out', 'cat', remote]);
        return parseUiDump(String(stdout));
      } catch (err) {
        last = err;
      }
    }
    throw last;
  } finally {
    await run(['shell', 'rm', '-f', remote]).catch(() => {});
  }
}
