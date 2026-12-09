// Tests for the local test server of the acceptance tests (scripts/test-server.mjs) itself.
// Each test starts an instance listening on a random port, so the fixed port used by the acceptance
// tests stays free.
//
//   cd acceptance && npm test
import assert from 'node:assert/strict';
import http from 'node:http';
import { test } from 'node:test';
import { TEST_SERVER_ORIGIN, TEST_SERVER_PORT } from '../../src/test-server-config.js';
import { startTestServer } from '../test-server.mjs';

/** Starts an instance, and closes it afterwards. */
async function withServer(run) {
  const server = await startTestServer({ port: 0, quiet: true });
  try {
    await run('http://127.0.0.1:' + server.address().port);
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Sends a request with http.get and gets the response before reading has started. */
function open(url, options = {}) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, options, (res) => resolve({ req, res }));
    req.on('error', reject);
  });
}

/** Reads the response to the end, recording when each chunk arrived. */
function drain(res) {
  return new Promise((resolve) => {
    const chunks = [];
    const times = [];
    let failed = false;
    res.on('data', (chunk) => { chunks.push(chunk); times.push(performance.now()); });
    res.on('error', () => { failed = true; });
    res.on('aborted', () => { failed = true; });
    res.on('close', () => resolve({ body: Buffer.concat(chunks), times, failed, complete: res.complete }));
  });
}

const stats = async (origin, id) => (await fetch(origin + '/stats?id=' + id)).json();

test('the port constant is fixed and the origin is built from it', () => {
  assert.equal(TEST_SERVER_PORT, 47831);
  assert.equal(TEST_SERVER_ORIGIN, 'http://127.0.0.1:47831');
});

test('/ping health check', async () => {
  await withServer(async (origin) => {
    const res = await fetch(origin + '/ping');
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { ok: true, server: 'nacre-acceptance-test-server' });
  });
});

test('/chunks: chunk count and chunk size come from the parameters, content follows the chunk index', async () => {
  await withServer(async (origin) => {
    const res = await fetch(origin + '/chunks?count=3&size=4');
    assert.equal(res.status, 200);
    assert.equal(await res.text(), 'aaaabbbbcccc');
  });
});

test('/chunks: no Content-Length by default (chunked transfer), present with length=1', async () => {
  await withServer(async (origin) => {
    const chunked = await open(origin + '/chunks?count=2&size=8');
    assert.equal(chunked.res.headers['content-length'], undefined);
    assert.equal(chunked.res.headers['transfer-encoding'], 'chunked');
    await drain(chunked.res);

    const sized = await open(origin + '/chunks?count=2&size=8&length=1');
    assert.equal(sized.res.headers['content-length'], '16');
    assert.equal(sized.res.headers['transfer-encoding'], undefined);
    assert.equal((await drain(sized.res)).body.length, 16);
  });
});

test('/chunks: tells the client not to sniff the content type (otherwise the system buffers a stretch before passing data up)', async () => {
  await withServer(async (origin) => {
    const { res } = await open(origin + '/chunks?count=1&size=1');
    assert.equal(res.headers['content-type'], 'application/octet-stream');
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    await drain(res);
  });
});

test('/chunks: type changes the response type, sniff=1 drops the "no sniffing" header', async () => {
  await withServer(async (origin) => {
    const typed = await open(origin + '/chunks?count=1&size=1&type=text/event-stream');
    assert.equal(typed.res.headers['content-type'], 'text/event-stream');
    assert.equal(typed.res.headers['x-content-type-options'], 'nosniff');
    await drain(typed.res);
    const loose = await open(origin + '/chunks?count=1&size=1&type=text/plain;charset=utf-8&sniff=1');
    assert.equal(loose.res.headers['content-type'], 'text/plain;charset=utf-8');
    assert.equal(loose.res.headers['x-content-type-options'], undefined);
    await drain(loose.res);
    assert.equal((await fetch(origin + '/chunks?type=not a type')).status, 400);
  });
});

test('/chunks: interval is the gap between chunks, which arrive one by one', async () => {
  await withServer(async (origin) => {
    const { res } = await open(origin + '/chunks?count=4&size=16&interval=80');
    const { body, times } = await drain(res);
    assert.equal(body.length, 64);
    assert.ok(times.length >= 3, 'arrives in at least three pieces, got ' + times.length);
    assert.ok(times.at(-1) - times[0] >= 150, 'first to last chunk: ' + (times.at(-1) - times[0]) + ' ms');
  });
});

test('/chunks: delay is how long to wait after the response headers and before the first chunk', async () => {
  await withServer(async (origin) => {
    const t0 = performance.now();
    const { res } = await open(origin + '/chunks?count=1&size=4&delay=200');
    const headersAt = performance.now() - t0;
    const { body, times } = await drain(res);
    assert.equal(body.toString(), 'aaaa');
    assert.ok(headersAt < 150, 'headers arrived at ' + headersAt + ' ms');
    assert.ok(times[0] - t0 >= 190, 'first chunk arrived at ' + (times[0] - t0) + ' ms');
  });
});

test('/drop: disconnects right after sending `after` chunks, the client receives an incomplete body', async () => {
  await withServer(async (origin) => {
    const { res } = await open(origin + '/drop?count=5&size=10&after=2&interval=20&length=1');
    assert.equal(res.headers['content-length'], '50');
    const { body, failed, complete } = await drain(res);
    assert.equal(body.toString(), 'aaaaaaaaaabbbbbbbbbb');
    assert.equal(complete, false);
    assert.equal(failed, true);
  });
});

test('/drop: without Content-Length it likewise disconnects before finishing', async () => {
  await withServer(async (origin) => {
    const { res } = await open(origin + '/drop?count=5&size=10&after=1');
    const { body, complete } = await drain(res);
    assert.equal(body.toString(), 'aaaaaaaaaa');
    assert.equal(complete, false);
  });
});

test('/drop: with reset=1 the connection is reset and the client gets a connection error', async () => {
  await withServer(async (origin) => {
    const { res } = await open(origin + '/drop?count=5&size=10&after=1&reset=1');
    const error = await new Promise((resolve) => {
      res.on('error', resolve);
      res.on('end', () => resolve(null));
      res.resume();
    });
    assert.equal(error?.code, 'ECONNRESET');
  });
});

test('/endless: keeps sending until the client disconnects; /stats shows how much it sent and whether the connection closed', async () => {
  await withServer(async (origin) => {
    const { req, res } = await open(origin + '/endless?id=e1&size=1024&interval=5');
    let received = 0;
    res.on('data', (chunk) => { received += chunk.length; });
    await sleep(150);
    const during = await stats(origin, 'e1');
    assert.equal(during.found, true);
    assert.equal(during.closed, false);
    assert.equal(during.finished, false);
    assert.ok(during.bytesSent >= 4096, 'sent so far: ' + during.bytesSent);
    assert.ok(received > 0);

    req.destroy();
    await sleep(100);
    const after = await stats(origin, 'e1');
    assert.equal(after.closed, true);
    assert.equal(after.finished, false);
    await sleep(100);
    assert.equal((await stats(origin, 'e1')).bytesSent, after.bytesSent, 'nothing more is sent after disconnecting');
  });
});

test('/endless: when the client does not read, the server stops once the buffer is full (backpressure) and resumes once it reads', async () => {
  await withServer(async (origin) => {
    // interval=0: send as fast as possible. The client does not read after getting the response
    const { req, res } = await open(origin + '/endless?id=bp&size=65536&interval=0');
    let last = -1;
    let stalled = null;
    for (let i = 0; i < 100; i++) {
      await sleep(100);
      const now = await stats(origin, 'bp');
      if (now.bytesSent === last && now.blocked) { stalled = now; break; }
      last = now.bytesSent;
    }
    assert.ok(stalled !== null, 'the server did not stall within 10 seconds');
    assert.equal(stalled.closed, false);

    // Start reading: the server carries on sending
    res.on('data', () => {});
    await sleep(300);
    const resumed = await stats(origin, 'bp');
    assert.ok(resumed.bytesSent > stalled.bytesSent,
              'before reading ' + stalled.bytesSent + ', after reading ' + resumed.bytesSent);
    req.destroy();
  });
});

test('/chunks is recorded in /stats too: finished after sending, and the connection ended normally', async () => {
  await withServer(async (origin) => {
    await (await fetch(origin + '/chunks?id=c1&count=2&size=3')).arrayBuffer();
    await sleep(50);
    const s = await stats(origin, 'c1');
    assert.equal(s.found, true);
    assert.equal(s.bytesSent, 6);
    assert.equal(s.chunksSent, 2);
    assert.equal(s.finished, true);
  });
});

test('/stats records when the server got each request and when its response ended (server clock)', async () => {
  await withServer(async (origin) => {
    const before = Date.now();
    await (await fetch(origin + '/chunks?id=t1&count=1&size=1&delay=100')).arrayBuffer();
    await sleep(50);
    const s = await stats(origin, 't1');
    assert.equal(typeof s.startedAt, 'number');
    assert.equal(typeof s.endedAt, 'number');
    assert.ok(s.startedAt >= before, 'startedAt is on the server clock, after the request was sent');
    assert.ok(s.endedAt - s.startedAt >= 90, 'endedAt comes after the delay');
  });
});

test('/stats: endedAt is null while the response is still being held', async () => {
  await withServer(async (origin) => {
    const pending = fetch(origin + '/chunks?id=t2&count=1&size=1&delay=300').then((r) => r.arrayBuffer());
    await sleep(100);
    const during = await stats(origin, 't2');
    assert.equal(during.found, true);
    assert.equal(typeof during.startedAt, 'number');
    assert.equal(during.endedAt, null);
    await pending;
  });
});

test('/stats tells requests held at the same time from ones handled one after another', async () => {
  await withServer(async (origin) => {
    const slow = origin + '/chunks?count=1&size=1&delay=200&id=';
    const overlapOf = async (ids) => {
      await sleep(50);
      const all = await Promise.all(ids.map((id) => stats(origin, id)));
      return Math.min(...all.map((s) => s.endedAt)) - Math.max(...all.map((s) => s.startedAt));
    };
    await Promise.all(['p0', 'p1', 'p2'].map((id) => fetch(slow + id).then((r) => r.arrayBuffer())));
    assert.ok(await overlapOf(['p0', 'p1', 'p2']) > 0, 'in parallel: the last one arrived before the first one ended');
    for (const id of ['q0', 'q1']) await (await fetch(slow + id)).arrayBuffer();
    assert.ok(await overlapOf(['q0', 'q1']) <= 0, 'one after another: the second arrived after the first ended');
  });
});

test('/echo: answers with the request it got (method, headers, body as text)', async () => {
  await withServer(async (origin) => {
    const get = await fetch(origin + '/echo', { headers: { 'X-Nacre-Test': 'one' } });
    assert.equal(get.status, 200);
    assert.match(get.headers.get('content-type') ?? '', /^text\/plain/);
    const seen = await get.json();
    assert.equal(seen.method, 'GET');
    assert.equal(seen.headers['x-nacre-test'], 'one');
    assert.equal(seen.body, '');
    const post = await (await fetch(origin + '/echo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'a=1&b=2',
    })).json();
    assert.equal(post.method, 'POST');
    assert.equal(post.headers['content-type'], 'application/x-www-form-urlencoded');
    assert.equal(post.body, 'a=1&b=2');
  });
});

test('POST is only taken by /echo', async () => {
  await withServer(async (origin) => {
    assert.equal((await fetch(origin + '/ping', { method: 'POST', body: 'x' })).status, 405);
  });
});

test('/stats: an unknown id', async () => {
  await withServer(async (origin) => {
    assert.deepEqual(await stats(origin, 'nope'), { id: 'nope', found: false });
    assert.equal((await fetch(origin + '/stats')).status, 400);
  });
});

test('/lines: one JSON value per line, and lines are split across two sends', async () => {
  await withServer(async (origin) => {
    const { res } = await open(origin + '/lines?count=3&interval=30');
    assert.equal(res.headers['content-type'], 'application/x-ndjson');
    const { body, times } = await drain(res);
    assert.equal(body.toString(), '{"n":0,"text":"第 0 行"}\n{"n":1,"text":"第 1 行"}\n{"n":2,"text":"第 2 行"}\n');
    assert.ok(times.length >= 3, 'arrived in ' + times.length + ' pieces');
  });
});

test('/status: responds with only a status code and no body', async () => {
  await withServer(async (origin) => {
    const none = await fetch(origin + '/status?code=204');
    assert.equal(none.status, 204);
    assert.equal(await none.text(), '');
    assert.equal((await fetch(origin + '/status?code=404')).status, 404);
    assert.equal((await fetch(origin + '/status?code=99')).status, 400);
  });
});

test('HEAD: headers but no body', async () => {
  await withServer(async (origin) => {
    const res = await fetch(origin + '/chunks?count=2&size=8&length=1', { method: 'HEAD' });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-length'), '16');
    assert.equal(await res.text(), '');
  });
});

test('bad parameters get 400, unknown paths get 404', async () => {
  await withServer(async (origin) => {
    assert.equal((await fetch(origin + '/chunks?count=abc')).status, 400);
    assert.equal((await fetch(origin + '/chunks?count=-1')).status, 400);
    assert.equal((await fetch(origin + '/chunks?size=99999999')).status, 400);
    assert.equal((await fetch(origin + '/drop?count=2&after=5')).status, 400);
    assert.equal((await fetch(origin + '/nowhere')).status, 404);
  });
});

test('a second instance on the same port: the error says clearly that the port is in use', async () => {
  await withServer(async (origin) => {
    const port = Number(new URL(origin).port);
    await assert.rejects(startTestServer({ port, quiet: true }), /already in use/);
  });
});

test('/ui: 503 when the adb location is unknown, 405 for anything but GET, compressed accepts only 0 and 1', async () => {
  const server = await startTestServer({ port: 0, quiet: true, adb: null });
  const origin = 'http://127.0.0.1:' + server.address().port;
  try {
    const res = await fetch(origin + '/ui');
    assert.equal(res.status, 503);
    assert.match((await res.json()).error, /adb is unknown/);
    assert.equal((await fetch(origin + '/ui', { method: 'POST' })).status, 405);
    assert.equal((await fetch(origin + '/ui?compressed=yes')).status, 400);
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
});

test('/toasts: 503 when the adb location is unknown, 405 for anything but GET, 400 without a package name', async () => {
  const server = await startTestServer({ port: 0, quiet: true, adb: null });
  const origin = 'http://127.0.0.1:' + server.address().port;
  try {
    const res = await fetch(origin + '/toasts?package=com.test.test');
    assert.equal(res.status, 503);
    assert.match((await res.json()).error, /adb is unknown/);
    assert.equal((await fetch(origin + '/toasts?package=com.test.test', { method: 'POST' })).status, 405);
    assert.equal((await fetch(origin + '/toasts')).status, 400);
    assert.equal((await fetch(origin + '/toasts?package=no%20such')).status, 400);
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
});
