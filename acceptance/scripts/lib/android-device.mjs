// Two small reads on the connected Android phone, for the test server's /pixel and /getprop
// (scripts/test-server.mjs):
// - the color of one pixel of a screenshot (screencap). The window group uses it to check that a
//   window marked secure really comes out black in screenshots
// - system properties (getprop). The Build step compares its values with the phone's own
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

/**
 * Parses the raw output of `screencap` (without -p): a header of width, height and pixel format
 * (and, from Android 9, a color space), each a little-endian 32-bit integer, then the pixels as
 * RGBA, 4 bytes each, row by row. The header length is told apart by the total length.
 * @param {Buffer} raw
 * @returns {{ width: number, height: number, pixel: (x: number, y: number) => number[] }}
 */
export function parseScreencap(raw) {
  if (raw.length < 12) throw new Error('screencap output too short: ' + raw.length + ' bytes');
  const width = raw.readUInt32LE(0);
  const height = raw.readUInt32LE(4);
  const format = raw.readUInt32LE(8);
  // 1 is RGBA_8888, the only format screencap writes on the phones we use
  if (format !== 1) throw new Error('unexpected screencap pixel format ' + format + ' (expected 1, RGBA_8888)');
  const header = raw.length - width * height * 4;
  if (header !== 12 && header !== 16) {
    throw new Error('screencap output of ' + raw.length + ' bytes does not match ' + width + '×' + height);
  }
  return {
    width,
    height,
    pixel(x, y) {
      if (!(x >= 0 && x < width && y >= 0 && y < height)) {
        throw new RangeError('pixel (' + x + ', ' + y + ') is outside ' + width + '×' + height);
      }
      const at = header + (y * width + x) * 4;
      return [raw[at], raw[at + 1], raw[at + 2], raw[at + 3]];
    },
  };
}

/**
 * Takes one screenshot and returns the color of the pixel at (fx, fy), given as fractions of the
 * width and height (0.5, 0.5 is the center)
 * @param {string} adb Path to adb
 * @param {{ fx: number, fy: number }} at
 */
export async function readPixel(adb, { fx, fy }) {
  const { stdout } = await execFileAsync(adb, ['exec-out', 'screencap'], {
    encoding: 'buffer',
    timeout: 30000,
    maxBuffer: 256 << 20,
  });
  const shot = parseScreencap(stdout);
  const x = Math.min(shot.width - 1, Math.floor(fx * shot.width));
  const y = Math.min(shot.height - 1, Math.floor(fy * shot.height));
  const [r, g, b, a] = shot.pixel(x, y);
  return { r, g, b, a, width: shot.width, height: shot.height };
}

/**
 * Reads system properties. A property that is not set comes back as an empty string, as getprop
 * prints it
 * @param {string} adb Path to adb
 * @param {string[]} names
 * @returns {Promise<Record<string, string>>}
 */
export async function getProps(adb, names) {
  /** @type {Record<string, string>} */
  const values = {};
  for (const name of names) {
    if (!/^[\w.-]+$/.test(name)) throw new Error('not a property name: ' + JSON.stringify(name));
    const { stdout } = await execFileAsync(adb, ['shell', 'getprop', name], { timeout: 30000 });
    values[name] = stdout.replace(/\r?\n$/, '');
  }
  return values;
}
