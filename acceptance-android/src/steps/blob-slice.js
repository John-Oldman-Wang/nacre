// Blob.slice() and Blob.stream(), following the File API.
//
// slice: negative indexes count from the end, indexes past either end are clamped, a start after the
// end gives an empty Blob. The two indexes are converted as Web IDL's [Clamp] long long: NaN is 0,
// halves round to the even integer, infinities clamp to the ends. contentType becomes '' when it is
// not all printable ASCII (U+0020 to U+007E), and is lowercased otherwise; without it the result's
// type is '' (it is not taken from the source). The result is a plain Blob, even when the source is a
// subclass. The expected values here were checked one by one against Chromium.
//
// What is sliced must read like any other Blob: arrayBuffer(), text(), stream(), and as a fetch
// body. The last part uses the local test server (/echo answers with the body it received); when the
// server is not running it is skipped with one unverified line.
//
// Copied from acceptance/src/steps/blob-slice.js; only the path of the test server's address differs.
import { TEST_SERVER_ORIGIN } from '../../../acceptance/src/test-server-config.js';

// Bytes as decimal numbers joined by commas; strings as hex code units (U+FFFD is visible)
const list = (/** @type {ArrayBuffer | Uint8Array} */ buffer) =>
  Array.from(buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer)).join(',');
const units = (/** @type {string} */ s) =>
  Array.from({ length: s.length }, (_, i) => s.charCodeAt(i).toString(16)).join(' ');

/** The name of what was thrown, or '(did not throw)' */
const thrown = (/** @type {() => unknown} */ fn) => {
  try { fn(); } catch (e) { return e instanceof Error ? e.name : String(e); }
  return '(did not throw)';
};

/**
 * Reads a stream to the end: [all the bytes, how many chunks, whether every chunk was a Uint8Array]
 * @param {ReadableStream<Uint8Array>} stream
 * @returns {Promise<[number[], number, boolean]>}
 */
async function drain(stream) {
  const reader = stream.getReader();
  /** @type {number[]} */
  const all = [];
  let chunks = 0;
  let typed = true;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks++;
    if (!(value instanceof Uint8Array)) typed = false;
    for (const b of value) all.push(b);
  }
  return [all, chunks, typed];
}

/**
 * Settles within ms, or rejects
 * @template T @param {Promise<T>} promise @param {number} ms @returns {Promise<T>}
 */
const within = (promise, ms) => Promise.race([
  promise,
  new Promise((_, reject) => setTimeout(() => reject(new Error('timed out')), ms)),
]);

/** @param {import('../main.js').StepContext} ctx */
export async function stepBlobSlice(ctx) {
  const { assert } = ctx;
  console.log('--- Blob.slice() / Blob.stream() ---');

  const source = new Blob(['abcdef'], { type: 'text/plain' });
  /** @param {unknown[]} args */
  const sliced = (...args) => /** @type {any} */ (source).slice(...args);

  // --- Ranges ---
  /** @type {[string, unknown[], string][]} */
  const ranges = [
    ['不给参数：整个', [], 'abcdef'],
    ['slice(2)：从 2 到末尾', [2], 'cdef'],
    ['slice(1, 3)', [1, 3], 'bc'],
    ['slice(-2)：负数从末尾往前数', [-2], 'ef'],
    ['slice(-4, -1)', [-4, -1], 'cde'],
    ['slice(0, 100)：结尾超出截到末尾', [0, 100], 'abcdef'],
    ['slice(100)：开头超出得到空的', [100], ''],
    ['slice(4, 2)：开头在结尾之后得到空的', [4, 2], ''],
    ['slice(-100, 2)：负数超出截到开头', [-100, 2], 'ab'],
    ['slice(2, -100)', [2, -100], ''],
    ['slice(undefined, 3)：undefined 当没给', [undefined, 3], 'abc'],
    ['slice(3, undefined)', [3, undefined], 'def'],
    // [Clamp] long long: round to the nearest integer, halves to the even one
    ['slice(1.5)：一半取偶数，是 2', [1.5], 'cdef'],
    ['slice(2.5)：一半取偶数，是 2', [2.5], 'cdef'],
    ['slice(3.5)：一半取偶数，是 4', [3.5], 'ef'],
    ['slice(1.4)：四舍', [1.4], 'bcdef'],
    ['slice(1.6)：五入', [1.6], 'cdef'],
    ['slice(0, 2.5)', [0, 2.5], 'ab'],
    ['slice(-1.5)：是 -2', [-1.5], 'ef'],
    ['slice(-2.5)：是 -2', [-2.5], 'ef'],
    ['slice(-0.5)：是 0', [-0.5], 'abcdef'],
    ['slice(NaN)：NaN 是 0', [NaN], 'abcdef'],
    ["slice('2', '4')：字符串转成数", ['2', '4'], 'cd'],
    ["slice('abc')：转不成数是 0", ['abc'], 'abcdef'],
    ['slice(null, 2)：null 是 0', [null, 2], 'ab'],
    ['slice(true)：true 是 1', [true], 'bcdef'],
    ['slice(Infinity)', [Infinity], ''],
    ['slice(-Infinity)', [-Infinity], 'abcdef'],
    ['slice(0, Infinity)', [0, Infinity], 'abcdef'],
    ['slice(0, -Infinity)', [0, -Infinity], ''],
    ['slice(2 ** 60)', [2 ** 60], ''],
    ['slice(-(2 ** 60))', [-(2 ** 60)], 'abcdef'],
    ['slice({ valueOf })：按 valueOf 转', [{ valueOf: () => 3 }], 'def'],
  ];
  for (const [label, args, expected] of ranges) {
    let actual;
    try {
      actual = await sliced(...args).text();
    } catch (e) {
      actual = 'throws ' + (e instanceof Error ? e.name : String(e));
    }
    assert('Blob.slice ' + label, actual, expected);
  }
  assert('Blob.slice 的 size：slice(1, 3) 是 2', source.slice(1, 3).size, 2);
  assert('Blob.slice 的 size：空的是 0', source.slice(4, 2).size, 0);

  // --- Argument errors ---
  assert('Blob.slice 开头是 Symbol 抛 TypeError', thrown(() => sliced(Symbol('x'))), 'TypeError');
  assert('Blob.slice 结尾是 BigInt 抛 TypeError', thrown(() => sliced(0, 1n)), 'TypeError');
  assert('Blob.slice contentType 是 Symbol 抛 TypeError', thrown(() => sliced(0, 2, Symbol('x'))), 'TypeError');
  assert('Blob.slice 用在不是 Blob 的对象上抛 TypeError',
         thrown(() => Blob.prototype.slice.call(/** @type {any} */ ({}))), 'TypeError');

  // --- contentType ---
  /** @type {[string, unknown, string][]} */
  const types = [
    ["'TEXT/Plain' 转成小写", 'TEXT/Plain', 'text/plain'],
    ['带参数的也整串转小写', 'text/plain;charset=UTF-8', 'text/plain;charset=utf-8'],
    ['有 ASCII 以外的字符时是空串', 'tëxt', ''],
    ['有换行时是空串', 'a\nb', ''],
    ['有 U+007F 时是空串', 'a\x7Fb', ''],
    ['空格和 ~ 是可打印的，留着', ' ~', ' ~'],
    ['数转成字符串', 42, '42'],
    ["null 转成 'null'", null, 'null'],
    ['undefined 当没给', undefined, ''],
    ['空串', '', ''],
  ];
  for (const [label, contentType, expected] of types) {
    assert('Blob.slice 的 type：' + label, sliced(0, 1, contentType).type, expected);
  }
  assert('Blob.slice 不给 contentType 时 type 是空串（不跟着原来的）', source.slice().type, '');

  // --- The result ---
  const whole = source.slice();
  assert('Blob.slice 得到的是 Blob', whole instanceof Blob, true);
  assert('Blob.slice 每次得到新的 Blob', whole !== source && whole !== source.slice(), true);
  assert('Blob.slice 之后原来的不变：size', source.size, 6);
  assert('Blob.slice 之后原来的不变：type', source.type, 'text/plain');
  assert('Blob.slice 之后原来的不变：内容', await source.text(), 'abcdef');
  assert('Blob.slice 再切一次', await source.slice(1, 5).slice(1, 3).text(), 'cd');
  assert('Blob.slice 再切一次，负数按切出来的长度数', await source.slice(1, 5).slice(-1).text(), 'e');
  const empty = source.slice(3, 3);
  assert('Blob.slice 空的：arrayBuffer 的长度', (await empty.arrayBuffer()).byteLength, 0);
  assert('Blob.slice 空的：text', await empty.text(), '');
  assert('Blob.slice 从空的 Blob 切', new Blob([]).slice(-1).size, 0);

  const octets = new Uint8Array(256).map((_, i) => i);
  const binary = new Blob([octets]);
  assert('Blob.slice 字节：slice(250)', list(await binary.slice(250).arrayBuffer()), '250,251,252,253,254,255');
  assert('Blob.slice 字节：slice(-3, 255)', list(await binary.slice(-3, 255).arrayBuffer()), '253,254');
  // '前缀' is e5 89 8d e7 bc 80 in UTF-8. Cutting in the middle of a character gives U+FFFD when
  // decoded, the same as text() on any Blob
  const chinese = new Blob(['前缀']);
  assert('Blob.slice 按字节切：slice(0, 3) 是一个整字', await chinese.slice(0, 3).text(), '前');
  assert('Blob.slice 按字节切：切在字的中间，text() 得到 U+FFFD',
         units(await chinese.slice(0, 4).text()), '524d fffd');

  // The ArrayBuffer handed out is a copy: writing to it changes neither the slice nor the source
  const part = binary.slice(10, 13);
  const copy = new Uint8Array(await part.arrayBuffer());
  copy[0] = 99;
  assert('Blob.slice 读出来的 ArrayBuffer 是拷贝：切出来的不变', list(await part.arrayBuffer()), '10,11,12');
  assert('Blob.slice 读出来的 ArrayBuffer 是拷贝：原来的不变', list(await binary.slice(10, 11).arrayBuffer()), '10');

  // A large Blob: the offsets must be right in the middle and at the end
  const large = new Uint8Array(1 << 20).map((_, i) => i % 251);
  const big = new Blob([large]);
  const expectedMiddle = Array.from({ length: 10 }, (_, i) => (500000 + i) % 251).join(',');
  assert('Blob.slice 1 MB 的中间一段', list(await big.slice(500000, 500010).arrayBuffer()), expectedMiddle);
  const expectedTail = Array.from({ length: 5 }, (_, i) => ((1 << 20) - 5 + i) % 251).join(',');
  assert('Blob.slice 1 MB 的最后 5 个字节', list(await big.slice(-5).arrayBuffer()), expectedTail);

  // A subclass: slice gives a plain Blob, and reads the size the runtime knows, not an overridden
  // getter
  class TaggedBlob extends Blob {}
  const fromSubclass = new TaggedBlob(['abc']).slice(1);
  assert('Blob.slice 子类切出来的是普通的 Blob', fromSubclass instanceof TaggedBlob, false);
  assert('Blob.slice 子类切出来的 constructor 是 Blob', fromSubclass.constructor === Blob, true);
  assert('Blob.slice 子类切出来的内容', await fromSubclass.text(), 'bc');
  class LyingBlob extends Blob {}
  Object.defineProperty(/** @type {object} */ (LyingBlob.prototype), 'size', { get: () => 1 });
  assert('Blob.slice 不经过子类覆写的 size', await new LyingBlob(['abcdef']).slice(-2).text(), 'ef');

  // --- stream() ---
  const streamed = source.slice(1, 4).stream();
  assert('Blob.stream 得到 ReadableStream', streamed instanceof ReadableStream, true);
  assert('Blob.stream 刚得到时没锁', streamed.locked, false);
  const [streamBytes, , typedChunks] = await drain(streamed);
  assert('Blob.stream 读出切出来的内容', new TextDecoder().decode(new Uint8Array(streamBytes)), 'bcd');
  assert('Blob.stream 每一块是 Uint8Array', typedChunks, true);
  const [emptyBytes, emptyChunks] = await drain(source.slice(2, 2).stream());
  assert('Blob.stream 空的 Blob：一块都没有', emptyChunks + ':' + emptyBytes.length, '0:0');
  assert('Blob.stream 每次得到新的流', source.stream() !== source.stream(), true);
  let iterated = '';
  for await (const chunk of source.stream()) iterated += new TextDecoder().decode(chunk, { stream: true });
  assert('Blob.stream 可以 for await', iterated, 'abcdef');
  const [bigBytes] = await drain(big.slice(-5).stream());
  assert('Blob.stream 1 MB 的最后 5 个字节', bigBytes.join(','), expectedTail);
  const cancelled = source.stream();
  await cancelled.cancel();
  assert('Blob.stream cancel 之后读到结束', (await cancelled.getReader().read()).done, true);
  assert('Blob.stream 读完之后 Blob 还能读', await source.text(), 'abcdef');
  const chunkSource = new Blob(['xyz']);
  const firstChunk = (await chunkSource.stream().getReader().read()).value;
  if (firstChunk !== undefined) firstChunk[0] = 0x41;
  assert('Blob.stream 读出来的块是拷贝：改它不影响 Blob', await chunkSource.text(), 'xyz');
  assert('Blob.stream 用在不是 Blob 的对象上抛 TypeError',
         thrown(() => Blob.prototype.stream.call(/** @type {any} */ ({}))), 'TypeError');

  // --- As a body ---
  const response = new Response(source.slice(1, 4, 'text/x-slice'));
  assert('Blob.slice 当 Response 的内容：Content-Type 是切出来的 type',
         response.headers.get('content-type'), 'text/x-slice');
  assert('Blob.slice 当 Response 的内容：text()', await response.text(), 'bcd');
  const request = new Request('https://example.com/', { method: 'POST', body: source.slice(2) });
  assert('Blob.slice 当 Request 的内容：text()', await request.text(), 'cdef');

  try {
    const echo = await within(fetch(TEST_SERVER_ORIGIN + '/echo', {
      method: 'POST', body: source.slice(2, 5, 'text/x-nacre'),
    }), 5000).then((r) => r.json());
    assert('Blob.slice 当 fetch 的请求体：服务器收到的内容', echo.body, 'cde');
    assert('Blob.slice 当 fetch 的请求体：Content-Type 是切出来的 type', echo.headers['content-type'], 'text/x-nacre');
    const letters = await within(fetch(TEST_SERVER_ORIGIN + '/echo', {
      method: 'POST', body: binary.slice(65, 70),
    }), 5000).then((r) => r.json());
    assert('Blob.slice 当 fetch 的请求体：从字节里切的一段', letters.body, 'ABCDE');
  } catch (e) {
    console.log('  ! Blob.slice 当 fetch 的请求体：本地测试服务器连不上，没验证（' +
                (e instanceof Error ? e.message : String(e)) + '）');
  }
}
