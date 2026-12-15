// CameraX live preview + bundled ML Kit barcode scanning: BarcodePreviewView, BarcodeScanner,
// BarcodeDetectEvent (@nacrejs/android-barcode).
//
// Split into two steps around stepPermissions:
//   - stepBarcodeBeforeGrant(ctx): runs while CAMERA permission is denied. Exercises all
//     constructor/property checks, offline BarcodeScanner.scanBitmap() with a generated QR Bitmap,
//     free-state InvalidStateError rejections, and CAMERA permission denial on attached start().
//   - stepBarcode(ctx): runs after stepPermissions has granted CAMERA. Exercises live CameraX
//     start(), hardware capabilities (hasTorch, zoom limits, focusAt, lens switch, scanning toggle,
//     formats/scaleType changes), stop(), and automatic release on detach.

/** @param {() => unknown} fn */
function syncThrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name : typeof err;
  }
}

/**
 * Inspects how a Promise settles: "resolved:<summary>" or "rejected:<Error.name>".
 * @param {Promise<unknown>} p
 * @param {(v: unknown) => string} [summarize]
 */
async function settled(p, summarize) {
  if (!(p instanceof Promise)) return 'notPromise:' + typeof p;
  try {
    const v = await p;
    return 'resolved:' + (summarize ? summarize(v) : String(v));
  } catch (err) {
    if (!(err instanceof Error)) return 'rejected:nonError:' + typeof err;
    return 'rejected:' + err.name;
  }
}

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Waits until fn() becomes truthy, up to ms milliseconds.
 * @param {() => boolean} fn
 * @param {number} ms
 */
async function waitFor(fn, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (fn()) return true;
    await sleep(40);
  }
  return fn();
}

// ---- Minimal ISO/IEC 18004 QR Code (Version 2-L, Byte mode, Mask 0) generator ----
// Used strictly inside tests to feed real Bitmap pixels into ML Kit BarcodeScanner.scanBitmap().

/** @param {number} a @param {number} b */
function gfMul(a, b) {
  let r = 0;
  let aa = a;
  let bb = b;
  while (bb > 0) {
    if (bb & 1) r ^= aa;
    aa <<= 1;
    if (aa & 0x100) aa ^= 0x11d;
    bb >>= 1;
  }
  return r;
}

/**
 * Computes Reed-Solomon generator polynomial for `degree` EC codewords over GF(256).
 * @param {number} degree
 */
function rsGenerator(degree) {
  let poly = [1];
  let root = 1;
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
    root = gfMul(root, 2);
  }
  return poly;
}

/** @param {Uint8Array} data @param {number} ecCount */
function rsRemainder(data, ecCount) {
  const gen = rsGenerator(ecCount);
  const work = new Uint8Array(data.length + ecCount);
  work.set(data, 0);
  for (let i = 0; i < data.length; i++) {
    const coef = work[i];
    if (coef === 0) continue;
    for (let j = 0; j < gen.length; j++) {
      work[i + j] ^= gfMul(gen[j], coef);
    }
  }
  return work.slice(data.length);
}

/**
 * Builds a 25x25 Version 2-L QR boolean module matrix for up to 32 UTF-8 bytes.
 * @param {string} text
 */
function buildQrV2LMatrix(text) {
  const payload = new TextEncoder().encode(text);
  if (payload.length > 32) throw new RangeError('Version 2-L test QR supports at most 32 bytes');
  const size = 25;
  const mod = Array.from({ length: size }, () => new Uint8Array(size));
  const reserved = Array.from({ length: size }, () => new Uint8Array(size));

  /** @param {number} r @param {number} c @param {boolean} dark */
  const put = (r, c, dark) => {
    mod[r][c] = dark ? 1 : 0;
    reserved[r][c] = 1;
  };
  /** @param {number} r0 @param {number} c0 */
  const putFinder = (r0, c0) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = r0 + dr;
        const c = c0 + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const onRing = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inCore = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        put(r, c, inOuter && (onRing || inCore));
      }
    }
  };
  putFinder(0, 0);
  putFinder(0, size - 7);
  putFinder(size - 7, 0);

  // Alignment pattern at (18, 18) for Version 2
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      const dark = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
      put(18 + dr, 18 + dc, dark);
    }
  }

  // Timing patterns & dark module
  for (let i = 8; i <= 16; i++) {
    put(6, i, i % 2 === 0);
    put(i, 6, i % 2 === 0);
  }
  put(4 * 2 + 9, 8, true);

  // Format information: Error correction L (01) + Mask 0 (000) -> 0x77C4 (111011111000100)
  const formatBits = 0b111011111000100;
  for (let i = 0; i <= 5; i++) put(8, i, ((formatBits >> (14 - i)) & 1) !== 0);
  put(8, 7, ((formatBits >> 8) & 1) !== 0);
  put(8, 8, ((formatBits >> 7) & 1) !== 0);
  put(7, 8, ((formatBits >> 6) & 1) !== 0);
  for (let i = 0; i <= 5; i++) put(5 - i, 8, ((formatBits >> (5 - i)) & 1) !== 0);

  for (let i = 0; i < 7; i++) put(size - 1 - i, 8, ((formatBits >> (14 - i)) & 1) !== 0);
  for (let i = 0; i < 8; i++) put(8, size - 8 + i, ((formatBits >> (7 - i)) & 1) !== 0);

  // Data codewords: 34 data + 10 EC
  /** @type {number[]} */
  const bits = [];
  /** @param {number} val @param {number} len */
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  pushBits(0b0100, 4); // Byte mode
  pushBits(payload.length, 8);
  for (const b of payload) pushBits(b, 8);
  const capBits = 34 * 8;
  const termLen = Math.min(4, capBits - bits.length);
  pushBits(0, termLen);
  while (bits.length % 8 !== 0) bits.push(0);

  const data = new Uint8Array(34);
  for (let i = 0; i < bits.length / 8; i++) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i * 8 + j];
    data[i] = byte;
  }
  const pads = [0xec, 0x11];
  for (let i = bits.length / 8, p = 0; i < 34; i++, p++) data[i] = pads[p % 2];

  const ec = rsRemainder(data, 10);
  const full = new Uint8Array(44);
  full.set(data, 0);
  full.set(ec, 34);

  // Place data bits in zigzag column pairs (right to left, skipping col 6) with Mask 0: (r + c) % 2 === 0
  let bitIdx = 0;
  let upward = true;
  for (let rightCol = size - 1; rightCol > 0; rightCol -= 2) {
    if (rightCol === 6) rightCol--;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (const c of [rightCol, rightCol - 1]) {
        if (reserved[r][c]) continue;
        const rawBit = bitIdx < full.length * 8 ? ((full[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1) : 0;
        const maskBit = (r + c) % 2 === 0 ? 1 : 0;
        mod[r][c] = rawBit ^ maskBit;
        bitIdx++;
      }
    }
    upward = !upward;
  }
  return mod;
}

/**
 * Renders a 25x25 QR matrix (plus 4-module white border) into a solid RGBA pixel buffer.
 * `rotateCCW90`: rotates the generated pixel grid 90 degrees counter-clockwise (so passing
 * `rotationDegrees: 90` restores the original upright orientation).
 * @param {string} text
 * @param {{ scale?: number, quiet?: number, rotateCCW90?: boolean }} [opts]
 */
async function createQrBitmap(text, { scale = 8, quiet = 4, rotateCCW90 = false } = {}) {
  const mat = buildQrV2LMatrix(text);
  const totalMods = mat.length + quiet * 2; // 33
  const dim = totalMods * scale;            // 264
  const pixels = new Uint8Array(dim * dim * 4);
  pixels.fill(255); // solid opaque white

  for (let mr = 0; mr < mat.length; mr++) {
    for (let mc = 0; mc < mat.length; mc++) {
      if (!mat[mr][mc]) continue;
      const baseY = (mr + quiet) * scale;
      const baseX = (mc + quiet) * scale;
      for (let dy = 0; dy < scale; dy++) {
        for (let dx = 0; dx < scale; dx++) {
          const uy = baseY + dy;
          const ux = baseX + dx;
          const x = rotateCCW90 ? uy : ux;
          const y = rotateCCW90 ? dim - 1 - ux : uy;
          const off = (y * dim + x) * 4;
          pixels[off] = 0;
          pixels[off + 1] = 0;
          pixels[off + 2] = 0;
          pixels[off + 3] = 255;
        }
      }
    }
  }
  const bmp = Bitmap.createBitmap({ width: dim, height: dim });
  await bmp.setPixels(pixels);
  return bmp;
}

async function createBlankBitmap(dim = 264) {
  const pixels = new Uint8Array(dim * dim * 4);
  pixels.fill(255);
  const bmp = Bitmap.createBitmap({ width: dim, height: dim });
  await bmp.setPixels(pixels);
  return bmp;
}

// ---- Acceptance steps ----

/** @param {import('../main.js').StepContext} ctx */
export async function stepBarcodeBeforeGrant(ctx) {
  const { assert } = ctx;
  console.log('--- Barcode (pre-grant & static scan) ---');

  // ---- Globals & event class ----
  assert('BarcodePreviewView 类存在', typeof BarcodePreviewView, 'function');
  assert('BarcodePreviewView 继承 View', BarcodePreviewView.prototype instanceof View, true);
  assert('BarcodeScanner 类存在', typeof BarcodeScanner, 'function');
  assert('BarcodeScanner 不能 new', syncThrown(() => new /** @type {any} */ (BarcodeScanner)()), 'TypeError');
  assert('BarcodeDetectEvent 类存在', typeof BarcodeDetectEvent, 'function');
  assert('BarcodeDetectEvent 无参抛 TypeError',
         syncThrown(() => new /** @type {any} */ (BarcodeDetectEvent)()), 'TypeError');

  const emptyEvt = new BarcodeDetectEvent('detect');
  assert('BarcodeDetectEvent 默认 barcodes 为空且冻结',
         Array.isArray(emptyEvt.barcodes) && emptyEvt.barcodes.length === 0 && Object.isFrozen(emptyEvt.barcodes),
         true);
  assert('BarcodeDetectEvent.barcodes 只读',
         syncThrown(() => { /** @type {any} */ (emptyEvt).barcodes = []; }), 'TypeError');

  // ---- Free BarcodePreviewView states & validation ----
  const free = new BarcodePreviewView();
  assert('free: scaleType 默认 fillCenter', free.scaleType, 'fillCenter');
  assert('free: lensFacing 默认 back', free.lensFacing, 'back');
  assert('free: formats 默认 null', free.formats, null);
  assert('free: scanning 默认 true', free.scanning, true);
  assert('free: torch 默认 false', free.torch, false);
  assert('free: zoomRatio 默认 1', free.zoomRatio, 1);
  assert('free: running 默认 false', free.running, false);
  assert('free: hasTorch 默认 false', free.hasTorch, false);
  assert('free: minZoomRatio 默认 1', free.minZoomRatio, 1);
  assert('free: maxZoomRatio 默认 1', free.maxZoomRatio, 1);

  free.scaleType = 'fitCenter';
  assert('free: 写 scaleType 后读回', free.scaleType, 'fitCenter');
  free.scaleType = /** @type {any} */ ('invalidScaleType');
  assert('free: 无效 scaleType 忽略并保持原值', free.scaleType, 'fitCenter');

  free.lensFacing = 'front';
  assert('free: 写 lensFacing 后读回', free.lensFacing, 'front');
  free.lensFacing = /** @type {any} */ ('side');
  assert('free: 无效 lensFacing 忽略并保持原值', free.lensFacing, 'front');

  free.formats = ['qrCode', 'ean13'];
  assert('free: 写 formats 后读回且冻结',
         JSON.stringify(free.formats) === '["qrCode","ean13"]' && Object.isFrozen(free.formats), true);
  free.formats = null;
  assert('free: formats 可清回 null', free.formats, null);
  assert('free: formats 给空数组抛 TypeError', syncThrown(() => { free.formats = []; }), 'TypeError');
  assert('free: formats 给未知格式抛 TypeError',
         syncThrown(() => { free.formats = /** @type {any} */ (['qrCode', 'badFmt']); }), 'TypeError');
  assert('free: formats 给非数组抛 TypeError',
         syncThrown(() => { free.formats = /** @type {any} */ ('qrCode'); }), 'TypeError');

  free.scanning = false;
  assert('free: 写 scanning 后读回', free.scanning, false);
  free.torch = true;
  assert('free: 写 torch 后读回', free.torch, true);
  free.zoomRatio = 1.5;
  assert('free: 写 zoomRatio 后读回', free.zoomRatio, 1.5);
  assert('free: zoomRatio <= 0 抛 TypeError', syncThrown(() => { free.zoomRatio = 0; }), 'TypeError');
  assert('free: zoomRatio 负数抛 TypeError', syncThrown(() => { free.zoomRatio = -2; }), 'TypeError');
  assert('free: zoomRatio NaN 抛 TypeError', syncThrown(() => { free.zoomRatio = NaN; }), 'TypeError');

  assert('free: start() 拒绝 InvalidStateError', await settled(free.start()), 'rejected:InvalidStateError');
  assert('free: focusAt() 拒绝 InvalidStateError', await settled(free.focusAt(10, 10)), 'rejected:InvalidStateError');
  assert('free: stop() 幂等 resolve', await settled(free.stop(), () => 'ok'), 'resolved:ok');

  // ---- BarcodeScanner.scanBitmap() validation ----
  assert('scanBitmap 无参拒绝 TypeError',
         await settled(/** @type {any} */ (BarcodeScanner).scanBitmap()), 'rejected:TypeError');
  assert('scanBitmap 非 Bitmap 拒绝 TypeError',
         await settled(BarcodeScanner.scanBitmap(/** @type {any} */ ({}))), 'rejected:TypeError');

  const qrUrl = 'https://nacre.js.org/barcode';
  const qrBitmap = await createQrBitmap(qrUrl);
  const blankBitmap = await createBlankBitmap();

  assert('scanBitmap formats 空数组拒绝 TypeError',
         await settled(BarcodeScanner.scanBitmap(qrBitmap, { formats: [] })), 'rejected:TypeError');
  assert('scanBitmap formats 未知格式拒绝 TypeError',
         await settled(BarcodeScanner.scanBitmap(qrBitmap, { formats: /** @type {any} */ (['noSuch']) })),
         'rejected:TypeError');
  assert('scanBitmap 非法 rotationDegrees 拒绝 TypeError',
         await settled(BarcodeScanner.scanBitmap(qrBitmap, { rotationDegrees: /** @type {any} */ (45) })),
         'rejected:TypeError');

  const recycled = Bitmap.createBitmap({ width: 16, height: 16 });
  recycled.recycle();
  assert('scanBitmap 已 recycle 的 Bitmap 拒绝 InvalidStateError',
         await settled(BarcodeScanner.scanBitmap(recycled)), 'rejected:InvalidStateError');

  // ---- BarcodeScanner.scanBitmap() real ML Kit decoding ----
  const blankRes = await BarcodeScanner.scanBitmap(blankBitmap);
  assert('scanBitmap 空白图返回空数组', Array.isArray(blankRes) && blankRes.length === 0, true);

  const qrRes = await BarcodeScanner.scanBitmap(qrBitmap);
  assert('scanBitmap 识别到 1 个 QR 码', qrRes.length, 1);
  if (qrRes.length >= 1) {
    const code = qrRes[0];
    assert('QR format 为 qrCode', code.format, 'qrCode');
    assert('QR valueType 为 url', code.valueType, 'url');
    assert('QR rawValue 精确匹配', code.rawValue, qrUrl);
    assert('QR displayValue 精确匹配', code.displayValue, qrUrl);
    const decodedBytes = code.rawBytes instanceof Uint8Array ? new TextDecoder().decode(code.rawBytes) : '';
    assert('QR rawBytes 为 Uint8Array 且字节完全一致',
           code.rawBytes instanceof Uint8Array && decodedBytes === qrUrl, true);
    const box = code.boundingBox;
    assert('QR boundingBox 在像素范围内',
           box !== null && box.left >= 0 && box.top >= 0 && box.right <= 264 && box.bottom <= 264 &&
           box.right > box.left && box.bottom > box.top, true);
    const pts = code.cornerPoints;
    assert('QR cornerPoints 有 4 个有效角点',
           Array.isArray(pts) && pts.length === 4 &&
           pts.every((p) => p.x >= 0 && p.x <= 264 && p.y >= 0 && p.y <= 264), true);
  }

  const mismatchFormats = await BarcodeScanner.scanBitmap(qrBitmap, { formats: ['ean13'] });
  assert('formats 只含 ean13 时过滤掉 QR 码', mismatchFormats.length, 0);

  const matchFormats = await BarcodeScanner.scanBitmap(qrBitmap, { formats: ['qrCode'] });
  assert('formats 含 qrCode 时识别到 1 个 QR 码', matchFormats.length, 1);

  const rotatedQr = await createQrBitmap(qrUrl, { rotateCCW90: true });
  const rotatedRes = await BarcodeScanner.scanBitmap(rotatedQr, { rotationDegrees: 90 });
  assert('rotationDegrees: 90 成功识别逆时针旋转 90° 的 QR 码',
         rotatedRes.length === 1 && rotatedRes[0].rawValue === qrUrl, true);

  // ---- Attached without CAMERA permission ----
  assert('当前 CAMERA 权限为 denied', application.checkSelfPermission('android.permission.CAMERA'), 'denied');
  const activity = ctx.activity;
  assert('pre-grant 有 activity', activity != null, true);
  if (activity == null) return;
  const host = new FrameLayout();
  host.layout.width = 'matchParent';
  host.layout.height = 'matchParent';
  const preview = new BarcodePreviewView();
  preview.layout.width = 240;
  preview.layout.height = 320;
  host.addView(preview);
  activity.contentView = host;

  /** @type {string[]} */
  const errs = [];
  preview.addEventListener('error', (e) => errs.push(e.error instanceof Error ? e.error.name : e.message));

  assert('无 CAMERA 权限时 start() 拒绝 NotAllowedError', await settled(preview.start()), 'rejected:NotAllowedError');
  assert('无权限失败后 running 为 false', preview.running, false);
  await sleep(60);
  assert('无权限失败触发了 error 事件', errs.some((x) => x.includes('NotAllowedError')), true);

  activity.contentView = null;
}

/** @param {import('../main.js').StepContext} ctx */
export async function stepBarcode(ctx) {
  const { assert } = ctx;
  console.log('--- Barcode (granted live CameraX preview) ---');

  const activity = ctx.activity;
  assert('granted step 有 activity', activity != null, true);
  if (activity == null) return;
  assert('stepPermissions 后 CAMERA 已授予', application.checkSelfPermission('android.permission.CAMERA'), 'granted');

  const container = new FrameLayout();
  container.layout.width = 'matchParent';
  container.layout.height = 'matchParent';

  const preview = new BarcodePreviewView();
  preview.layout.width = 'matchParent';
  preview.layout.height = 'matchParent';
  container.addView(preview);

  // Overlay View above preview to verify standard ViewGroup layering works around PreviewView
  const overlay = new View();
  overlay.layout.width = 160;
  overlay.layout.height = 160;
  overlay.layout.gravity = ['centerHorizontal', 'centerVertical'];
  container.addView(overlay);

  activity.contentView = container;

  let startEvents = 0;
  let stopEvents = 0;
  /** @type {string[]} */
  const runtimeErrors = [];
  preview.addEventListener('start', () => { startEvents++; });
  preview.addEventListener('stop', () => { stopEvents++; });
  preview.addEventListener('error', (e) => runtimeErrors.push(e.message));

  // Allow one layout pass so PreviewView has non-zero surface bounds
  await sleep(120);

  assert('授予权限后 start() resolve', await settled(preview.start(), () => 'ok'), 'resolved:ok');
  assert('start() 后 running 为 true', preview.running, true);
  assert('start() 触发 start 事件', await waitFor(() => startEvents >= 1, 1500), true);
  assert('已运行时再次 start() 幂等 resolve', await settled(preview.start(), () => 'ok'), 'resolved:ok');
  assert('start() 后 minZoomRatio / maxZoomRatio 有效',
         preview.minZoomRatio > 0 && preview.minZoomRatio <= 1 && preview.maxZoomRatio >= preview.minZoomRatio, true);
  assert('hasTorch 为 boolean', typeof preview.hasTorch, 'boolean');

  // Exercise camera controls while live
  preview.zoomRatio = Math.min(2, preview.maxZoomRatio);
  preview.scanning = false;
  assert('运行中可切 scanning=false', preview.scanning, false);
  preview.scanning = true;
  preview.scaleType = 'fitCenter';
  preview.formats = ['qrCode', 'ean13'];
  preview.formats = null;
  if (preview.hasTorch) {
    preview.torch = true;
    await sleep(60);
    preview.torch = false;
  } else {
    preview.torch = true;
    preview.torch = false;
  }

  assert('focusAt(NaN, 10) 拒绝 TypeError', await settled(preview.focusAt(NaN, 10)), 'rejected:TypeError');
  const focusOutcome = await settled(preview.focusAt(50, 50), () => 'ok');
  assert('运行中 focusAt(50, 50) 不抛未定义异常',
         focusOutcome === 'resolved:ok' || focusOutcome === 'rejected:OperationError', true);

  // Switch front and back camera while running
  preview.lensFacing = 'front';
  await sleep(150);
  preview.lensFacing = 'back';
  await sleep(150);
  assert('切换前后置摄像头后仍处于 running', preview.running, true);

  // Explicit stop
  assert('stop() resolve', await settled(preview.stop(), () => 'ok'), 'resolved:ok');
  assert('stop() 后 running 为 false', preview.running, false);
  assert('stop() 触发 stop 事件', await waitFor(() => stopEvents >= 1, 1500), true);
  assert('stop() 后 hasTorch 回落 false', preview.hasTorch, false);
  assert('stop() 后 minZoomRatio/maxZoomRatio 回落 1',
         preview.minZoomRatio === 1 && preview.maxZoomRatio === 1, true);
  assert('stop() 后 focusAt() 拒绝 InvalidStateError',
         await settled(preview.focusAt(20, 20)), 'rejected:InvalidStateError');

  // Detach auto-stops active camera
  const prevStops = stopEvents;
  assert('stop 后可重新 start()', await settled(preview.start(), () => 'ok'), 'resolved:ok');
  assert('重新 start 后 running 为 true', preview.running, true);
  container.removeView(preview);
  assert('detach 后 running 自动变回 false', await waitFor(() => preview.running === false, 2000), true);
  assert('detach 自动触发 stop 事件', await waitFor(() => stopEvents > prevStops, 2000), true);
  assert('live 预览过程无意外 error 事件', runtimeErrors.length, 0);

  activity.contentView = null;
}
