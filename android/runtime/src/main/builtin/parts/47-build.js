// Device information: Build and Build.VERSION. The native side is BuildDomain.kt.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx.
//
// Java's static fields under the same names. They are constants of the system image: fetched from
// native all at once on the first read, then kept; read-only (writing throws TypeError in strict
// mode), arrays and objects frozen. Fields that only exist from a later Android are missing on older
// systems. TIME is the build time in milliseconds since 1970. Not provided: the deprecated CPU_ABI,
// CPU_ABI2, RADIO, SERIAL and VERSION.SDK; getSerial() (needs a permission ordinary Apps cannot
// get); getMajorSdkVersion / getMinorSdkVersion (worked out from SDK_INT_FULL); VERSION_CODES
// (compare SDK_INT with numbers).
(function (ctx) {
  'use strict';

  const { define, nativeClassCallValue, toInteger } = ctx;

  // Build's fields, and the Android API level each appeared in (0: there from Android 11, the
  // oldest we support)
  const FIELDS = [
    ['BOARD', 0], ['BOOTLOADER', 0], ['BRAND', 0], ['DEVICE', 0], ['DISPLAY', 0], ['FINGERPRINT', 0],
    ['HARDWARE', 0], ['HOST', 0], ['ID', 0], ['MANUFACTURER', 0], ['MODEL', 0], ['PRODUCT', 0],
    ['SUPPORTED_32_BIT_ABIS', 0], ['SUPPORTED_64_BIT_ABIS', 0], ['SUPPORTED_ABIS', 0], ['TAGS', 0],
    ['TIME', 0], ['TYPE', 0], ['UNKNOWN', 0], ['USER', 0],
    ['ODM_SKU', 31], ['SKU', 31], ['SOC_MANUFACTURER', 31], ['SOC_MODEL', 31],
    ['STRONGBOX_MANUFACTURER', 37], ['STRONGBOX_MODEL', 37],
  ];

  function deepFreeze(v) {
    if (v !== null && typeof v === 'object') {
      for (const k of Object.keys(v)) deepFreeze(v[k]);
      Object.freeze(v);
    }
    return v;
  }

  // Everything, fetched on the first read: { build, version, fingerprintedPartitions }
  let values = null;
  const all = () => values !== null ? values : (values = deepFreeze(nativeClassCallValue('@build', 'values', [])));

  class Build {
    constructor() {
      throw new TypeError('Illegal constructor: Build only has static fields');
    }
  }

  // Read-only static fields: getters without setters (assigning throws TypeError in strict mode),
  // not configurable
  function constant(name, read) {
    Object.defineProperty(Build, name, { get: read, enumerable: true, configurable: false });
  }
  const levels = new Map();
  const hasLevel = (level) => {
    if (level === 0) return true;
    if (!levels.has(level)) levels.set(level, nativeClassCallValue('@build', 'hasSdk', [level]) === true);
    return levels.get(level);
  };
  for (const [name, level] of FIELDS) {
    if (hasLevel(level)) constant(name, () => all().build[name]);
  }
  // The system version
  constant('VERSION', () => all().version);
  // The partitions that have their own fingerprint (system, vendor, odm…): { name, fingerprint,
  // buildTimeMillis }
  constant('fingerprintedPartitions', () => all().fingerprintedPartitions);
  // The baseband (radio) firmware version; null when it is not known yet (the radio has not
  // started) or the device has none. Asked on every read
  constant('radioVersion', () => nativeClassCallValue('@build', 'radioVersion', []));

  // Whether a known issue (by its id, a number) has had its fix backported to this system: 'fixed',
  // 'notApplicable', 'notFixed' or 'unknown'. From Android 16 QPR2 on; missing before that
  if (nativeClassCallValue('@build', 'hasBackportedFixStatus', []) === true) {
    define(Build, 'getBackportedFixStatus', function getBackportedFixStatus(id) {
      if (arguments.length < 1) {
        throw new TypeError('getBackportedFixStatus: 1 argument required, but only 0 present');
      }
      return nativeClassCallValue('@build', 'getBackportedFixStatus', [toInteger(id, 'getBackportedFixStatus: id')]);
    });
  }

  define(globalThis, 'Build', Build);
})
