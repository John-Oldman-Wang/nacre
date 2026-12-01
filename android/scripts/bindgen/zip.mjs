// Reads zip files (both jars and annotations.zip are zips). Read-only, and only the two storage
// methods bindgen needs: stored and deflate.
//
// Uses Node's built-in zlib, with no dependencies and no external unzip: android.jar has over six
// thousand files, and starting a process for each one is too slow.
import zlib from 'node:zlib';

const EOCD = 0x06054b50;
const CENTRAL = 0x02014b50;
const LOCAL = 0x04034b50;

/**
 * @param {Buffer} buf
 * @returns {Map<string, () => Buffer>} path -> function that returns the contents (decompressed
 *   only when used)
 */
export function readZip(buf) {
  // The end of central directory record is between the last 22 bytes and 64 KB (it may be followed
  // by a comment)
  let end = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 0xffff); i--) {
    if (buf.readUInt32LE(i) === EOCD) { end = i; break; }
  }
  if (end < 0) throw new Error('not a zip file: no end of central directory record');
  const count = buf.readUInt16LE(end + 10);
  let p = buf.readUInt32LE(end + 16);
  const entries = new Map();
  for (let n = 0; n < count; n++) {
    if (buf.readUInt32LE(p) !== CENTRAL) throw new Error('broken zip file: bad central directory entry');
    const method = buf.readUInt16LE(p + 10);
    const compressed = buf.readUInt32LE(p + 20);
    const nameLength = buf.readUInt16LE(p + 28);
    const extraLength = buf.readUInt16LE(p + 30);
    const commentLength = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nameLength);
    p += 46 + nameLength + extraLength + commentLength;
    if (name.endsWith('/')) continue;
    entries.set(name, () => {
      if (buf.readUInt32LE(local) !== LOCAL) throw new Error('broken zip file: bad local header for ' + name);
      const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
      // Sizes come from the central directory: the local header may have 0 (written as a stream,
      // with the sizes recorded after the data)
      const data = buf.subarray(start, start + compressed);
      if (method === 0) return data;
      if (method === 8) return zlib.inflateRawSync(data);
      throw new Error('unsupported zip compression method ' + method + ' for ' + name);
    });
  }
  return entries;
}
