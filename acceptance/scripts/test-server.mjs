#!/usr/bin/env node
// Local test server for the acceptance tests: the peer for the "read while downloading" step
// (src/steps/fetch-stream.js), and it also takes Java heap dumps on the phone for the Android
// acceptance tests (/heap).
//
// A public test site (httpbin) cannot control how the response is split into chunks, when it is
// cut off or how fast it is sent, and cannot see whether the client really stopped, so these can
// only be checked against our own server.
//
//   node acceptance/scripts/test-server.mjs      listens on 127.0.0.1:47831, Ctrl+C to stop
//
// Uses only Node's built-in modules. The port is in src/test-server-config.js; the acceptance steps
// take it from there too.
//
// Endpoints (all GET, parameters in the query string; HEAD is also accepted and returns only the
// headers):
//
//   /ping                     Liveness check. Returns {"ok":true,"server":"nacre-acceptance-test-server"}
//   /chunks                   Sends chunk by chunk, then ends normally
//       count=3                 How many chunks
//       size=1024               Bytes per chunk. Every byte of chunk i is 'a' + i % 26
//       interval=0              Milliseconds between two chunks
//       delay=0                 Milliseconds to wait after the headers are sent, before the first chunk
//       length=0                1: with Content-Length; 0: without (chunked transfer)
//       type=application/octet-stream   The response's Content-Type
//       sniff=0                 1: do not send the "do not guess the type" header (X-Content-Type-Options)
//       id=                     A name for this response, to look it up later with /stats
//   /drop                     Like /chunks, but cuts the connection after sending `after` chunks
//       after=1                 How many chunks before cutting
//       reset=0                 0: close the connection normally (FIN); 1: reset it (RST)
//   /endless                  Keeps sending until the client disconnects. If the client does not
//       size=16384 interval=0 id=   read, it stops there and waits
//   /lines                    Text with one JSON per line, each line deliberately sent in two parts
//       count=5 interval=100 id=
//   /status?code=204          Returns only this status code, with no body
//   /echo                     Answers with the request it got, as JSON in a text/plain body:
//                             { method, headers (names in lowercase), body (as UTF-8 text) }. The
//                             one endpoint that also takes POST
//   /stats?id=<name>          Looks up one response: how much was sent, whether it was held up by
//                             the client's slow reading, whether the connection was closed, and
//                             when the request arrived and the response ended (server clock)
//   /heap                     Android device: has this package's process collect garbage first,
//       package=                then dumps the Java heap and counts the instances of class and its
//       class=                  subclasses, added up. Returns {"debuggable":true,"count":N}; a
//                               package that is not debuggable (Release) cannot be dumped and returns
//                               {"debuggable":false}. Needs adb: startTestServer's adb option, or the
//                               NACRE_ADB or ANDROID_HOME environment variable
//                               (android/scripts/run-device.sh passes NACRE_ADB when starting the
//                               server). Returns 503 if adb is not found, 500 if adb fails. GET only
//   /ui                       Android device: dumps the screen structure once (uiautomator dump),
//       compressed=0            returns {"nodes":[{text, contentDesc, className, bounds}, ...]}.
//                               compressed=1 keeps only what the screen reader can see
//                               (--compressed). adb and errors are handled as for /heap. GET only
//   /pixel                    Android device: takes one screenshot (screencap) and returns the
//       fx=0.5 fy=0.5           color of one pixel, {"r","g","b","a","width","height"}; fx and fy
//                               are fractions of the width and height (0.5, 0.5 is the center).
//                               adb and errors are handled as for /heap. GET only
//   /getprop                  Android device: reads system properties, returns {"values":{name:
//       names=a,b               value}}; a property that is not set is an empty string. adb and
//                               errors are handled as for /heap. GET only
//   /toasts                   Android device: the text toasts of one package in the system's
//       package=                queue right now (dumpsys notification), returns {"toasts":[{text,
//                               duration}, ...]}, the one showing first; duration is Java's constant
//                               (0 short, 1 long). adb and errors are handled as for /heap. GET only
import http from 'node:http';
import { pathToFileURL } from 'node:url';
import { TEST_SERVER_PORT } from '../src/test-server-config.js';
import { countOnDevice, findAdb } from './lib/android-heap.mjs';
import { dumpUi } from './lib/android-ui.mjs';
import { getProps, readPixel, readToasts } from './lib/android-device.mjs';

const HOST = '127.0.0.1';
const SERVER_NAME = 'nacre-acceptance-test-server';

// Parameter limits: this is a test server; with a wrong parameter it should rather return 400 than
// really send several GB
const LIMITS = {
  count: 100000,
  size: 1 << 20,       // 1 MiB
  interval: 60000,
  delay: 60000,
};

// How many responses' statistics are remembered. Enough for one acceptance run; beyond that the
// oldest are dropped
const MAX_TRACKED = 200;

class BadRequest extends Error {}

/**
 * Takes a non-negative integer from the query string.
 * @param {URLSearchParams} query
 * @param {string} name
 * @param {number} fallback
 * @param {number} max
 */
function intParam(query, name, fallback, max) {
  const raw = query.get(name);
  if (raw === null || raw === '') return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 0 || value > max) {
    throw new BadRequest(name + ' must be an integer between 0 and ' + max + ', got ' + JSON.stringify(raw));
  }
  return value;
}

/** The contents of chunk index: size identical bytes, 'a' + index % 26. */
const chunkOf = (index, size) => Buffer.alloc(size, 97 + (index % 26));

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Parameters of /heap: the package name and the fully qualified class name
const PACKAGE_NAME = /^[A-Za-z][\w]*(\.[A-Za-z][\w]*)+$/;
const CLASS_NAME = /^[A-Za-z_$][\w$]*(\.[A-Za-z_$][\w$]*)+$/;

/**
 * @param {{ port?: number, host?: string, quiet?: boolean, adb?: string | null }} [options]
 *   port defaults to the fixed port of the acceptance tests; 0 lets the system pick one (for tests).
 *   host defaults to 127.0.0.1; it is 0.0.0.0 when an iPhone connects over the LAN, and then the
 *   endpoints that call adb are not served.
 *   adb is the path of the adb used by /heap; when omitted it is looked up from environment
 *   variables (see lib/android-heap.mjs), null means none
 * @returns {Promise<http.Server>} The server, already listening
 */
export function startTestServer(options = {}) {
  const port = options.port === undefined ? TEST_SERVER_PORT : options.port;
  // By default it listens only on this machine. When an iPhone has to connect over the LAN it
  // listens on all addresses (host: '0.0.0.0'): then /heap and /ui, the endpoints that call adb,
  // are not served, so that nobody on the LAN can use them to drive the connected Android phone
  const host = options.host === undefined ? HOST : options.host;
  const local = host === HOST;
  const log = options.quiet ? () => {} : (line) => console.log(line);
  const adb = !local ? null : options.adb === undefined ? findAdb() : options.adb;
  // One heap dump at a time: two dumps at once on the phone slow each other down and fight over the
  // file
  let heapQueue = Promise.resolve();
  // Screen dumps also one at a time: when two uiautomator instances connect at once, one of them
  // fails
  let uiQueue = Promise.resolve();

  /**
   * Statistics of every response that has an id; this is what /stats looks up.
   * startedAt and endedAt are on the server's clock (Date.now(), milliseconds): when the request
   * was taken, and when its response ended or its connection closed (null until then). Comparing
   * them across responses tells whether several requests were held at the same time, without
   * depending on how busy the client's thread was.
   * @type {Map<string, { bytesSent: number, chunksSent: number, blocked: boolean,
   *                      finished: boolean, closed: boolean, startedAt: number,
   *                      endedAt: number | null }>}
   */
  const tracked = new Map();

  /**
   * Starts a statistics entry. Responses without an id are recorded too, they just cannot be looked
   * up.
   */
  const track = (id, res) => {
    const entry = {
      bytesSent: 0, chunksSent: 0, blocked: false, finished: false, closed: false,
      startedAt: Date.now(), endedAt: /** @type {number | null} */ (null),
    };
    if (id !== null && id !== '') {
      tracked.delete(id);
      tracked.set(id, entry);
      while (tracked.size > MAX_TRACKED) tracked.delete(tracked.keys().next().value);
    }
    // close: the connection is gone, or this response has ended. Both happen; finished tells
    // whether everything was sent
    res.on('close', () => {
      entry.closed = true;
      if (entry.endedAt === null) entry.endedAt = Date.now();
    });
    return entry;
  };

  /**
   * Writes one chunk and returns only **once the client can take it**: write() returning false means
   * the buffer is full, so nothing more is pushed in until drain. If the client never reads, this
   * waits here forever; that is the `blocked` state in /stats, which the backpressure checks look at.
   * Returns false if the connection is already closed.
   */
  const write = async (res, entry, chunk) => {
    if (entry.closed || res.destroyed) return false;
    const accepted = res.write(chunk);
    entry.bytesSent += chunk.length;
    entry.chunksSent += 1;
    if (!accepted) {
      entry.blocked = true;
      await new Promise((resolve) => {
        const done = () => { res.off('drain', done); res.off('close', done); resolve(); };
        res.on('drain', done);
        res.on('close', done);
      });
      entry.blocked = false;
    }
    return !entry.closed;
  };

  const sendJSON = (res, status, value) => {
    const body = JSON.stringify(value);
    res.writeHead(status, {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(body),
      'Cache-Control': 'no-store',
    });
    res.end(body);
  };

  // Response headers shared by the binary endpoints.
  //
  // nosniff: when a response declares no type, or declares a text type, iOS's networking library
  // first collects a stretch of content to guess the type and hands nothing up until it has enough;
  // then "when does the first chunk arrive" would measure how long it collected. Declared as binary
  // and with guessing forbidden, data is handed up as soon as it arrives
  const streamHeaders = (type, sniff = false) => {
    const headers = { 'Content-Type': type, 'Cache-Control': 'no-store' };
    if (!sniff) headers['X-Content-Type-Options'] = 'nosniff';
    return headers;
  };

  /** /chunks and /drop: a null dropAfter means sending everything and ending normally. */
  const sendChunks = async (req, res, query, dropAfter) => {
    const count = intParam(query, 'count', 3, LIMITS.count);
    const size = intParam(query, 'size', 1024, LIMITS.size);
    const interval = intParam(query, 'interval', 0, LIMITS.interval);
    const delay = intParam(query, 'delay', 0, LIMITS.delay);
    const withLength = intParam(query, 'length', 0, 1) === 1;
    const reset = intParam(query, 'reset', 0, 1) === 1;
    if (dropAfter !== null && dropAfter >= count) {
      throw new BadRequest('after must be less than count, otherwise nothing is dropped');
    }
    const entry = track(query.get('id'), res);
    // The type and "may it be guessed" can be changed: what is measured is when the client's
    // networking library hands up the response headers, and these two may affect it
    const type = query.get('type') ?? 'application/octet-stream';
    if (!/^[\w.+-]+\/[\w.+-]+(;\s*charset=[\w-]+)?$/.test(type)) {
      throw new BadRequest('type must look like a media type, got ' + JSON.stringify(type));
    }
    const headers = streamHeaders(type, intParam(query, 'sniff', 0, 1) === 1);
    if (withLength) headers['Content-Length'] = String(count * size);
    res.writeHead(200, headers);
    if (req.method === 'HEAD') { entry.finished = true; res.end(); return; }
    // Send the headers now, without waiting for the first chunk: what is measured is when the
    // client's networking library hands up the response while "the headers have arrived but the
    // content has not"
    res.flushHeaders();
    if (delay > 0) await sleep(delay);
    for (let i = 0; i < count; i++) {
      if (dropAfter !== null && i === dropAfter) {
        // Cut off before finishing. First let the chunks already written really go out, then tear
        // down the connection: destroying it directly may drop what was written before as well, and
        // then the client would not see "cut off halfway through reading"
        await sleep(Math.max(interval, 30));
        // The two ways of cutting look different to the peer: a normal close says "the other side
        // has finished sending", a reset says "the connection broke". When a response without
        // Content-Length is closed normally, some clients cannot tell it was not finished
        if (reset) res.socket?.resetAndDestroy();
        else res.destroy();
        return;
      }
      if (i > 0 && interval > 0) await sleep(interval);
      if (!await write(res, entry, chunkOf(i, size))) return;
    }
    entry.finished = true;
    res.end();
  };

  const sendEndless = async (req, res, query) => {
    const size = intParam(query, 'size', 16384, LIMITS.size);
    const interval = intParam(query, 'interval', 0, LIMITS.interval);
    if (size === 0) throw new BadRequest('size must be at least 1');
    const entry = track(query.get('id'), res);
    res.writeHead(200, streamHeaders('application/octet-stream'));
    if (req.method === 'HEAD') { entry.finished = true; res.end(); return; }
    res.flushHeaders();
    for (let i = 0; ; i++) {
      if (!await write(res, entry, chunkOf(i, size))) return;
      // Yield once even when interval is 0, otherwise this loop starves other requests (/stats)
      if (interval > 0) await sleep(interval);
      else await new Promise((resolve) => setImmediate(resolve));
    }
  };

  const sendLines = async (req, res, query) => {
    const count = intParam(query, 'count', 5, LIMITS.count);
    const interval = intParam(query, 'interval', 100, LIMITS.interval);
    const entry = track(query.get('id'), res);
    res.writeHead(200, streamHeaders('application/x-ndjson'));
    if (req.method === 'HEAD') { entry.finished = true; res.end(); return; }
    res.flushHeaders();
    // Every line is sent in two parts, cut in the middle of the three bytes of a Chinese character:
    // the reading side has to join lines on newlines itself, and must not assume a chunk ends with
    // a complete character
    let carry = Buffer.alloc(0);
    for (let i = 0; i < count; i++) {
      const line = Buffer.from(JSON.stringify({ n: i, text: '第 ' + i + ' 行' }) + '\n', 'utf8');
      const cut = line.indexOf(0xe7) + 1;   // "第" is E7 AC AC; cut after its first byte
      if (!await write(res, entry, Buffer.concat([carry, line.subarray(0, cut)]))) return;
      carry = line.subarray(cut);
      if (interval > 0) await sleep(interval);
    }
    if (carry.length > 0 && !await write(res, entry, carry)) return;
    entry.finished = true;
    res.end();
  };

  const handle = async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://' + HOST);
    const query = url.searchParams;
    if (req.method !== 'GET' && req.method !== 'HEAD' && !(req.method === 'POST' && url.pathname === '/echo')) {
      sendJSON(res, 405, { error: 'only GET and HEAD (and POST to /echo)' });
      return;
    }
    switch (url.pathname) {
      case '/ping':
        sendJSON(res, 200, { ok: true, server: SERVER_NAME });
        return;
      case '/chunks':
        await sendChunks(req, res, query, null);
        return;
      case '/drop':
        await sendChunks(req, res, query, intParam(query, 'after', 1, LIMITS.count));
        return;
      case '/endless':
        await sendEndless(req, res, query);
        return;
      case '/lines':
        await sendLines(req, res, query);
        return;
      case '/echo': {
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        const body = JSON.stringify({
          method: req.method,
          headers: req.headers,
          body: Buffer.concat(chunks).toString('utf8'),
        });
        // text/plain, so that a web page shows it as text: document.body.innerText is the JSON
        res.writeHead(200, {
          'Content-Type': 'text/plain; charset=utf-8',
          'Content-Length': Buffer.byteLength(body),
          'Cache-Control': 'no-store',
        });
        res.end(req.method === 'HEAD' ? undefined : body);
        return;
      }
      case '/status': {
        const code = intParam(query, 'code', 204, 599);
        if (code < 200) throw new BadRequest('code must be between 200 and 599');
        res.writeHead(code, { 'Cache-Control': 'no-store' });
        res.end();
        return;
      }
      case '/stats': {
        const id = query.get('id');
        if (id === null || id === '') throw new BadRequest('id is required');
        const entry = tracked.get(id);
        sendJSON(res, 200, entry === undefined ? { id, found: false } : { id, found: true, ...entry });
        return;
      }
      case '/heap': {
        // Dumping the heap has side effects; HEAD does not do it
        if (req.method !== 'GET') {
          sendJSON(res, 405, { error: '/heap only takes GET' });
          return;
        }
        const pkg = query.get('package') ?? '';
        const cls = query.get('class') ?? '';
        if (!PACKAGE_NAME.test(pkg)) throw new BadRequest('package must be a package name, got ' + JSON.stringify(pkg));
        if (!CLASS_NAME.test(cls)) throw new BadRequest('class must be a fully qualified class name, got ' + JSON.stringify(cls));
        if (adb === null) {
          sendJSON(res, 503, { error: 'adb is unknown: set NACRE_ADB or ANDROID_HOME before starting the server' });
          return;
        }
        const job = heapQueue.then(() => countOnDevice(adb, pkg, cls));
        heapQueue = job.catch(() => {});
        try {
          sendJSON(res, 200, await job);
        } catch (err) {
          sendJSON(res, 500, { error: err instanceof Error ? err.message : String(err) });
        }
        return;
      }
      case '/ui': {
        if (req.method !== 'GET') {
          sendJSON(res, 405, { error: '/ui only takes GET' });
          return;
        }
        const compressed = query.get('compressed') ?? '0';
        if (compressed !== '0' && compressed !== '1') {
          throw new BadRequest('compressed must be 0 or 1, got ' + JSON.stringify(compressed));
        }
        if (adb === null) {
          sendJSON(res, 503, { error: 'adb is unknown: set NACRE_ADB or ANDROID_HOME before starting the server' });
          return;
        }
        const job = uiQueue.then(() => dumpUi(adb, { compressed: compressed === '1' }));
        uiQueue = job.catch(() => {});
        try {
          sendJSON(res, 200, { nodes: await job });
        } catch (err) {
          sendJSON(res, 500, { error: err instanceof Error ? err.message : String(err) });
        }
        return;
      }
      case '/pixel': {
        if (req.method !== 'GET') {
          sendJSON(res, 405, { error: '/pixel only takes GET' });
          return;
        }
        const fraction = (name) => {
          const raw = query.get(name) ?? '0.5';
          const n = Number(raw);
          if (raw === '' || !(n >= 0 && n <= 1)) throw new BadRequest(name + ' must be between 0 and 1, got ' + JSON.stringify(raw));
          return n;
        };
        const fx = fraction('fx');
        const fy = fraction('fy');
        if (adb === null) {
          sendJSON(res, 503, { error: 'adb is unknown: set NACRE_ADB or ANDROID_HOME before starting the server' });
          return;
        }
        try {
          sendJSON(res, 200, await readPixel(adb, { fx, fy }));
        } catch (err) {
          sendJSON(res, 500, { error: err instanceof Error ? err.message : String(err) });
        }
        return;
      }
      case '/getprop': {
        if (req.method !== 'GET') {
          sendJSON(res, 405, { error: '/getprop only takes GET' });
          return;
        }
        const names = (query.get('names') ?? '').split(',').filter((n) => n !== '');
        if (names.length === 0 || names.some((n) => !/^[\w.-]+$/.test(n))) {
          throw new BadRequest('names must be a comma-separated list of property names, got ' + JSON.stringify(query.get('names')));
        }
        if (adb === null) {
          sendJSON(res, 503, { error: 'adb is unknown: set NACRE_ADB or ANDROID_HOME before starting the server' });
          return;
        }
        try {
          sendJSON(res, 200, { values: await getProps(adb, names) });
        } catch (err) {
          sendJSON(res, 500, { error: err instanceof Error ? err.message : String(err) });
        }
        return;
      }
      case '/toasts': {
        if (req.method !== 'GET') {
          sendJSON(res, 405, { error: '/toasts only takes GET' });
          return;
        }
        const pkg = query.get('package') ?? '';
        if (!PACKAGE_NAME.test(pkg)) throw new BadRequest('package must be a package name, got ' + JSON.stringify(pkg));
        if (adb === null) {
          sendJSON(res, 503, { error: 'adb is unknown: set NACRE_ADB or ANDROID_HOME before starting the server' });
          return;
        }
        try {
          sendJSON(res, 200, { toasts: await readToasts(adb, pkg) });
        } catch (err) {
          sendJSON(res, 500, { error: err instanceof Error ? err.message : String(err) });
        }
        return;
      }
      default:
        sendJSON(res, 404, { error: 'no such path: ' + url.pathname });
    }
  };

  const server = http.createServer((req, res) => {
    log(req.method + ' ' + req.url);
    handle(req, res).catch((err) => {
      if (err instanceof BadRequest && !res.headersSent) {
        sendJSON(res, 400, { error: err.message });
        return;
      }
      if (!(err instanceof BadRequest)) console.error(err);
      res.destroy();
    });
  });
  // Every chunk sent should go out as soon as possible, without the system holding it back to make
  // larger packets
  server.on('connection', (socket) => { socket.setNoDelay(true); });

  return new Promise((resolve, reject) => {
    server.once('error', (err) => {
      if (/** @type {NodeJS.ErrnoException} */ (err).code === 'EADDRINUSE') {
        reject(new Error(host + ':' + port + ' is already in use: ' +
                         'another test server is probably running'));
        return;
      }
      reject(err);
    });
    server.listen(port, host, () => resolve(server));
  });
}

// When run directly (not imported by the tests), listen on the fixed port
if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  startTestServer().then((server) => {
    const address = /** @type {import('node:net').AddressInfo} */ (server.address());
    console.log(SERVER_NAME + ' listening on http://' + address.address + ':' + address.port);
    console.log('Ctrl+C to stop');
    const stop = () => {
      server.closeAllConnections();
      server.close(() => process.exit(0));
    };
    process.on('SIGINT', stop);
    process.on('SIGTERM', stop);
  }, (err) => {
    console.error(err.message);
    process.exit(1);
  });
}
