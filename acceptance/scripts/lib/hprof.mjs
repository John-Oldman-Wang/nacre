// Counts the instances of a class, subclasses included, in a Java heap dump (hprof).
//
// For the acceptance tests: whether the old activity was released after an Android activity was
// destroyed (the activity-lifecycle step of acceptance-android dumps the heap through the test
// server's /heap and counts instances of the activity class).
//
// What am dumpheap produces on a phone is Android's own hprof: it has a few more record types than
// the standard format (the 0x89–0x90 roots, 0xC3 primitive arrays without data, 0xFE heap names).
// Both are understood here, with no need to convert with hprof-conv first.
// For the format see OpenJDK's hprof description and AOSP's art/runtime/hprof/hprof.cc.

// How many bytes a primitive value takes (2 is an object reference, which takes one id)
const VALUE_SIZE = { 4: 1, 5: 2, 6: 4, 7: 8, 8: 1, 9: 2, 10: 4, 11: 8 };

// Heap sub-records that hold only an id, or an id followed by a fixed length: tag -> how many more
// bytes follow the id
const FIXED = {
  0xff: 0,      // ROOT UNKNOWN
  0x01: -1,     // ROOT JNI GLOBAL: two ids, handled separately
  0x02: 8,      // ROOT JNI LOCAL
  0x03: 8,      // ROOT JAVA FRAME
  0x04: 4,      // ROOT NATIVE STACK
  0x05: 0,      // ROOT STICKY CLASS
  0x06: 4,      // ROOT THREAD BLOCK
  0x07: 0,      // ROOT MONITOR USED
  0x08: 8,      // ROOT THREAD OBJECT
  0x89: 0,      // ROOT INTERNED STRING (Android)
  0x8a: 0,      // ROOT FINALIZING (Android)
  0x8b: 0,      // ROOT DEBUGGER (Android)
  0x8c: 0,      // ROOT REFERENCE CLEANUP (Android)
  0x8d: 0,      // ROOT VM INTERNAL (Android)
  0x8e: 8,      // ROOT JNI MONITOR (Android)
  0x90: 0,      // ROOT UNREACHABLE (Android)
  0xc3: 9,      // PRIMITIVE ARRAY NODATA (Android): u4 stack, u4 count, u1 type
};

/**
 * Counts the instances of className and its subclasses in buf.
 * @param {Uint8Array} bytes The whole hprof
 * @param {string} className Fully qualified, separated by dots or slashes:
 * nacre.runtime.NacreActivity
 * @returns {number}
 */
export function countInstances(bytes, className) {
  const buf = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const wanted = className.replaceAll('/', '.');
  const headerEnd = buf.indexOf(0);
  if (headerEnd < 0 || !buf.subarray(0, headerEnd).toString('latin1').startsWith('JAVA PROFILE')) {
    throw new Error('not an hprof file');
  }
  let pos = headerEnd + 1;
  const idSize = buf.readUInt32BE(pos);
  if (idSize !== 4 && idSize !== 8) throw new Error('unsupported id size ' + idSize);
  pos += 4 + 8;
  const id = idSize === 4
    ? (p) => buf.readUInt32BE(p)
    : (p) => buf.readUInt32BE(p) * 2 ** 32 + buf.readUInt32BE(p + 4);
  const valueSize = (type) => {
    if (type === 2) return idSize;
    const size = VALUE_SIZE[type];
    if (size === undefined) throw new Error('unknown value type ' + type);
    return size;
  };

  /** @type {Map<number, string>} */
  const strings = new Map();
  /** @type {Map<number, number>} class object id -> string id of its name */
  const classNames = new Map();
  /** @type {Map<number, number>} class object id -> id of its superclass */
  const supers = new Map();
  /** @type {Map<number, number>} class object id -> instance count */
  const counts = new Map();

  const heap = (p, end) => {
    while (p < end) {
      const tag = buf[p++];
      const fixed = FIXED[tag];
      if (tag === 0x01) {
        p += 2 * idSize;
      } else if (fixed !== undefined) {
        p += idSize + fixed;
      } else if (tag === 0xfe) {          // HEAP DUMP INFO (Android): u4 heap type, id of the heap name
        p += 4 + idSize;
      } else if (tag === 0x20) {          // CLASS DUMP
        const cls = id(p);
        p += idSize + 4;
        supers.set(cls, id(p));
        p += idSize * 6 + 4;              // superclass, loader, signers, protection domain, two reserved, instance size
        let n = buf.readUInt16BE(p); p += 2;
        for (let i = 0; i < n; i++) { p += 2; const t = buf[p]; p += 1 + valueSize(t); }
        n = buf.readUInt16BE(p); p += 2;
        for (let i = 0; i < n; i++) { p += idSize; const t = buf[p]; p += 1 + valueSize(t); }
        n = buf.readUInt16BE(p); p += 2;
        p += n * (idSize + 1);
      } else if (tag === 0x21) {          // INSTANCE DUMP
        p += idSize + 4;
        const cls = id(p);
        p += idSize;
        const size = buf.readUInt32BE(p);
        p += 4 + size;
        counts.set(cls, (counts.get(cls) ?? 0) + 1);
      } else if (tag === 0x22) {          // OBJECT ARRAY DUMP
        p += idSize + 4;
        const n = buf.readUInt32BE(p);
        p += 4 + idSize + n * idSize;
      } else if (tag === 0x23) {          // PRIMITIVE ARRAY DUMP
        p += idSize + 4;
        const n = buf.readUInt32BE(p);
        p += 4;
        const t = buf[p];
        p += 1 + n * valueSize(t);
      } else {
        throw new Error('unknown heap dump tag 0x' + tag.toString(16) + ' at ' + (p - 1));
      }
    }
    if (p !== end) throw new Error('heap dump segment overruns its length');
  };

  while (pos < buf.length) {
    const tag = buf[pos];
    const length = buf.readUInt32BE(pos + 5);
    const body = pos + 9;
    if (body + length > buf.length) throw new Error('truncated hprof record at ' + pos);
    if (tag === 0x01) {                   // STRING
      strings.set(id(body), buf.subarray(body + idSize, body + length).toString('utf8'));
    } else if (tag === 0x02) {            // LOAD CLASS
      classNames.set(id(body + 4), id(body + 8 + idSize));
    } else if (tag === 0x0c || tag === 0x1c) {   // HEAP DUMP / HEAP DUMP SEGMENT
      heap(body, body + length);
    }
    pos = body + length;
  }

  // Classes whose name matches (several class loaders may each have one)
  const targets = new Set();
  for (const [cls, nameId] of classNames) {
    if ((strings.get(nameId) ?? '').replaceAll('/', '.') === wanted) targets.add(cls);
  }
  /** @type {Map<number, boolean>} */
  const memo = new Map();
  const isTarget = (cls) => {
    const known = memo.get(cls);
    if (known !== undefined) return known;
    let result = false;
    for (let c = cls, steps = 0; c !== undefined && c !== 0 && steps < 1000; c = supers.get(c), steps++) {
      if (targets.has(c)) { result = true; break; }
    }
    memo.set(cls, result);
    return result;
  };
  let total = 0;
  for (const [cls, n] of counts) if (isTarget(cls)) total += n;
  return total;
}
