// Web pages, third step: storage partitions and cookies.
//
// The shape follows iOS (which follows Electron): webPreferences.partition, the global session
// (defaultSession, fromPartition), Session (cookies, isPersistent, clearStorageData), Cookies (get,
// set, remove). The cases are adapted from the iOS ones; three things Android cannot do:
// - cookies.get must be given filter.url (the system can only read by address); without it, it
//   rejects with NotSupportedError
// - There is no changed event (the system does not notify): listening for it treats it as a custom
//   event that never arrives
// - There are no in-memory-only partitions: a partition name without persist: throws
//   NotSupportedError on the spot
// "The page really uses these cookies" is checked with the local test server (127.0.0.1:47831), not
// the internet.

/** @param {() => unknown} fn */
function thrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name + ': ' + err.message : String(err);
  }
}

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** @param {Promise<any>} p */
const settled = (p) => p.then((value) => value, (err) => 'REJECTED ' + err.name + ': ' + err.message);

const SERVER = 'http://127.0.0.1:47831';

/** @param {import("../main.js").StepContext} ctx */
export async function stepWebViewSession(ctx) {
  const { assert } = ctx;
  const activity = /** @type {Activity} */ (ctx.activity);
  console.log('--- 网页：存储分区和 cookie ---');

  const screen = new LinearLayout();
  screen.orientation = 'vertical';
  const insets = activity.windowInsets;
  screen.paddingTop = insets === null ? 60 : insets.systemBars.top + 8;
  activity.contentView = screen;

  /** @type {WebView[]} */
  const views = [];
  /** Creates and attaches a web page that uses a given partition @param {string} [partition] */
  const viewIn = (partition) => {
    const view = new WebView(partition === undefined ? undefined : { webPreferences: { partition } });
    view.layout.width = 'matchParent';
    view.layout.height = 60;
    screen.addView(view);
    views.push(view);
    return view.webContents;
  };

  // ===== How partitions are written =====
  assert('网页数据：不带 persist: 的分区（只在内存里）当场抛',
         thrown(() => new WebView({ webPreferences: { partition: 'acceptance-mem' } })),
         "NotSupportedError: WebView: in-memory partitions are not supported on Android; use 'persist:<name>'");
  assert('网页数据：fromPartition 不带 persist: 也当场抛',
         thrown(() => session.fromPartition('acceptance-mem')),
         "NotSupportedError: session.fromPartition: in-memory partitions are not supported on Android; use 'persist:<name>'");
  assert('网页数据：partition: undefined 视为没带', thrown(() => new WebView({ webPreferences: { partition: undefined } })), '没抛');
  assert("网页数据：partition 是空串、'persist:'，都是默认的那一份",
         thrown(() => { new WebView({ webPreferences: { partition: '' } }); new WebView({ webPreferences: { partition: 'persist:' } }); }),
         '没抛');

  // ===== Partitions: the same name is shared, different names are isolated (localStorage) =====
  const storageKey = 'acceptance-' + Date.now();
  /** @param {WebContents} from */
  const readKey = (from) => settled(from.executeJavaScript('localStorage.getItem(' + JSON.stringify(storageKey) + ')'));
  /** @param {string} [partition] */
  const loadedIn = async (partition) => {
    const contents = viewIn(partition);
    await contents.loadFile('web/next.html');
    return contents;
  };
  const persistA = await loadedIn('persist:acceptance-a');
  await persistA.executeJavaScript('localStorage.setItem(' + JSON.stringify(storageKey) + ', "A")');
  assert('网页数据：写的那张自己读得到', await readKey(persistA), 'A');
  assert('网页数据：同名分区的另一张网页读得到', await readKey(await loadedIn('persist:acceptance-a')), 'A');
  assert('网页数据：不同名的分区读不到', await readKey(await loadedIn('persist:acceptance-b')), null);
  assert('网页数据：默认的那一份读不到', await readKey(await loadedIn()), null);
  await persistA.executeJavaScript('localStorage.removeItem(' + JSON.stringify(storageKey) + ')');

  // ===== Session =====
  const ses = session.fromPartition('persist:acceptance-cookies');
  assert('网页数据：session.defaultSession 每次是同一个对象', session.defaultSession === session.defaultSession, true);
  assert("网页数据：fromPartition('') 就是默认的那一份", session.fromPartition('') === session.defaultSession, true);
  assert("网页数据：fromPartition('persist:') 也是", session.fromPartition('persist:') === session.defaultSession, true);
  assert('网页数据：同一个分区名是同一个对象', session.fromPartition('persist:acceptance-cookies') === ses, true);
  assert('网页数据：不同的分区是不同的对象', session.fromPartition('persist:acceptance-a') === ses, false);
  const plain = viewIn();
  assert('网页数据：没写分区的网页，session 是默认的那一份', plain.session === session.defaultSession, true);
  const partitioned = viewIn('persist:acceptance-cookies');
  assert('网页数据：写了分区的网页，session 是那个分区的', partitioned.session === ses, true);
  assert('网页数据：它是 Session', ses instanceof Session, true);
  assert('网页数据：Session 不能自己建',
         thrown(() => new /** @type {any} */ (Session)()),
         'TypeError: Illegal constructor: Session is created by the system, not by new');
  assert('网页数据：Android 上的分区都落盘，isPersistent() 是 true', ses.isPersistent(), true);
  assert('网页数据：默认的那一份也是', session.defaultSession.isPersistent(), true);
  const jar = ses.cookies;
  assert('网页数据：读两次 cookies 是同一个对象', ses.cookies === jar, true);

  await ses.clearStorageData({ storages: ['cookies'] });

  // changed: the system does not notify, so it is a custom event
  let cookieChanges = 0;
  const onCookieChange = () => { cookieChanges++; };
  assert('网页数据：监听 changed 不报错', thrown(() => jar.addEventListener('changed', onCookieChange)), '没抛');

  // ===== Write and read =====
  const A = 'https://a.example.test/';
  const expiry = Math.floor(Date.now() / 1000) + 3600;
  await jar.set({ url: A, name: 'host', value: '1' });
  await jar.set({ url: A, name: 'site', value: '2', domain: 'example.test', expirationDate: expiry });
  await jar.set({ url: A, name: 'deep', value: '3', path: '/x' });
  await jar.set({ url: A, name: 'locked', value: '4', secure: true, httpOnly: true, sameSite: 'strict', expirationDate: expiry });
  await jar.set({ url: 'https://other.test/', name: 'host', value: '5' });

  /** @param {Cookie[]} list */
  const cookieNames = (list) => list.map((c) => c.name + '@' + c.domain).sort().join(' ');
  const atA = await jar.get({ url: A + 'x/y' });
  console.log('  网页数据：实测 a.example.test/x/y 下读到 ' + JSON.stringify(atA));
  assert('网页数据：url 筛，路径在 /x 下面，四条都带上',
         cookieNames(atA), 'deep@a.example.test host@a.example.test locked@a.example.test site@.example.test');
  /** @param {string} name */
  const pick = (name) => atA.find((c) => c.name === name);
  const hostCookie = pick('host');
  const siteCookie = pick('site');
  const lockedCookie = pick('locked');
  if (hostCookie && siteCookie && lockedCookie) {
    assert('网页数据：只给 url，属于那一个主机，hostOnly 是 true',
           hostCookie.domain + ',' + hostCookie.hostOnly, 'a.example.test,true');
    assert('网页数据：没给过期时间，session 是 true，没有 expirationDate 这个字段',
           hostCookie.session + ',' + ('expirationDate' in hostCookie), 'true,false');
    assert('网页数据：path、secure、httpOnly 的默认值',
           [hostCookie.path, hostCookie.secure, hostCookie.httpOnly].join(','), '/,false,false');
    console.log('  网页数据：实测没给 sameSite 时读回来是 ' + hostCookie.sameSite);
    assert('网页数据：给了 domain，补上开头的点，hostOnly 是 false',
           siteCookie.domain + ',' + siteCookie.hostOnly, '.example.test,false');
    assert('网页数据：给了过期时间，session 是 false，expirationDate 原样读回来',
           siteCookie.session + ',' + siteCookie.expirationDate, 'false,' + expiry);
    assert('网页数据：secure、httpOnly、sameSite 写得进去',
           [lockedCookie.secure, lockedCookie.httpOnly, lockedCookie.sameSite].join(','), 'true,true,strict');
    assert('网页数据：字段的顺序是固定的', Object.keys(siteCookie).join(','),
           'name,value,domain,hostOnly,path,secure,httpOnly,session,expirationDate,sameSite');
  } else {
    console.log('  ✗ 写进去的 cookie 没读回来: ' + cookieNames(atA));
  }

  // ===== Filtering =====
  assert('网页数据：url 筛，路径不对的 deep 不在',
         cookieNames(await jar.get({ url: A })), 'host@a.example.test locked@a.example.test site@.example.test');
  assert('网页数据：url 筛，子域名拿得到带点的那条，拿不到只属于别的主机的',
         cookieNames(await jar.get({ url: 'https://b.example.test/' })), 'site@.example.test');
  assert('网页数据：url 筛，http 的地址拿不到 secure 的',
         cookieNames(await jar.get({ url: 'http://a.example.test/' })), 'host@a.example.test site@.example.test');
  assert('网页数据：url 加 name', cookieNames(await jar.get({ url: A, name: 'host' })), 'host@a.example.test');
  assert('网页数据：url 加 domain', cookieNames(await jar.get({ url: A, domain: 'example.test' })),
         'host@a.example.test locked@a.example.test site@.example.test');
  assert('网页数据：url 加 path', cookieNames(await jar.get({ url: A + 'x/', path: '/x' })), 'deep@a.example.test');
  assert('网页数据：url 加 secure', cookieNames(await jar.get({ url: A, secure: true })), 'locked@a.example.test');
  assert('网页数据：url 加 session', cookieNames(await jar.get({ url: A, session: false })),
         'locked@a.example.test site@.example.test');
  assert('网页数据：url 加 httpOnly', cookieNames(await jar.get({ url: A, httpOnly: true })), 'locked@a.example.test');
  const noURL = "REJECTED NotSupportedError: cookies.get: Android reads cookies by url only; pass filter.url";
  // @ts-expect-error filter.url is required on Android; checks it rejects without one
  assert('网页数据：不给 url 不能读，拒绝', await settled(jar.get()), noURL);
  // @ts-expect-error filter.url is required on Android; checks it rejects without one
  assert('网页数据：只给 name 也不能读', await settled(jar.get({ name: 'host' })), noURL);
  assert('网页数据：url 是空串等于没给', await settled(jar.get({ url: '' })), noURL);

  // ===== Overwrite, remove =====
  await jar.set({ url: A, name: 'host', value: '改过' });
  const afterOverwrite = await jar.get({ url: A, name: 'host' });
  assert('网页数据：同名同域同路径再写一次，盖掉，不多一条',
         afterOverwrite.length + ',' + (afterOverwrite[0] && afterOverwrite[0].value), '1,改过');
  await jar.remove(A, 'host');
  assert('网页数据：remove 之后这个地址下的那条没了', (await jar.get({ url: A, name: 'host' })).length, 0);
  assert('网页数据：别的域名同名的还在', cookieNames(await jar.get({ url: 'https://other.test/', name: 'host' })),
         'host@other.test');
  await jar.remove(A, 'site');
  assert('网页数据：remove 带 domain 的那条也删得掉', (await jar.get({ url: A, name: 'site' })).length, 0);
  assert('网页数据：remove 一条不存在的，不报错', await settled(jar.remove(A, 'no-such')), undefined);

  // ===== Bad arguments: a rejected Promise is returned =====
  assert('网页数据：set 没给 url', await settled(jar.set(/** @type {any} */ ({ name: 'x' }))),
         'REJECTED TypeError: cookies.set: the url is invalid');
  assert('网页数据：set 的 url 不是 http(s)', await settled(jar.set({ url: 'ftp://a.example.test/', name: 'x' })),
         'REJECTED TypeError: cookies.set: the url must be http or https');
  assert('网页数据：set 传了 null', String(await settled(jar.set(/** @type {any} */ (null)))).startsWith('REJECTED TypeError'), true);
  assert('网页数据：sameSite 写错，列出能用的',
         await settled(jar.set({ url: A, name: 'x', sameSite: /** @type {any} */ ('none') })),
         'REJECTED TypeError: sameSite has no value "none"; expected one of: unspecified / no_restriction / lax / strict');
  assert('网页数据：expirationDate 不是数',
         String(await settled(jar.set({ url: A, name: 'x', expirationDate: /** @type {any} */ ('abc') })))
           .startsWith('REJECTED TypeError: expirationDate must be a finite number'), true);
  assert('网页数据：get 的 url 不合法', await settled(jar.get({ url: 'nonsense' })),
         'REJECTED TypeError: cookies.get: the url is invalid');
  assert('网页数据：系统拒收 cookie 时拒绝成 TypeError（和 iOS 同文）',
         await settled(jar.set({ url: 'http://a.example.test/', name: 'sec', value: '1', secure: true })),
         'REJECTED TypeError: cookies.set: these details do not make a valid cookie');
  assert('网页数据：出错的那几次没有写进去东西', (await jar.get({ url: A, name: 'x' })).length, 0);

  await sleep(500);
  assert('网页数据：写和删都不派发 changed（系统不通知）', cookieChanges, 0);
  jar.removeEventListener('changed', onCookieChange);

  // ===== Partitions do not share =====
  assert('网页数据：默认的那一份里没有这个分区的 cookie',
         (await session.defaultSession.cookies.get({ url: A + 'x/y' })).length, 0);

  // ===== The page really uses these cookies (local test server) =====
  await jar.set({ url: SERVER + '/', name: 'fromapp', value: 'yes' });
  await jar.set({ url: SERVER + '/', name: 'secret', value: 'hidden', httpOnly: true });
  await partitioned.loadURL(SERVER + '/ping');
  assert('网页数据：网页的 document.cookie 看得到普通的，看不到 httpOnly 的',
         await settled(partitioned.executeJavaScript('document.cookie')), 'fromapp=yes');
  await partitioned.executeJavaScript('document.cookie = "frompage=1; max-age=600; path=/"; 1');
  await sleep(300);
  assert('网页数据：网页自己写的，App 这边读得到', (await jar.get({ url: SERVER + '/', name: 'frompage' })).length, 1);
  assert('网页数据：默认分区的网页看不到这个分区的 cookie',
         await (async () => { await plain.loadURL(SERVER + '/ping'); return settled(plain.executeJavaScript('document.cookie')); })(),
         '');

  // ===== Clearing data =====
  await partitioned.loadFile('web/next.html');
  await partitioned.executeJavaScript('localStorage.setItem("acceptance-clear", "1")');
  await jar.set({ url: A, name: 'again', value: '1' });
  await ses.clearStorageData({ origin: 'https://a.example.test', storages: ['cookies'] });
  assert('网页数据：按 origin 清 cookie，这个主机的没了', (await jar.get({ url: A })).length, 0);
  assert('网页数据：按 origin 清 cookie，别的站点的还在', (await jar.get({ url: 'https://other.test/' })).length, 1);
  await ses.clearStorageData({ storages: ['cookies'] });
  assert('网页数据：只清 cookie，cookie 全没了', (await jar.get({ url: 'https://other.test/' })).length, 0);
  assert('网页数据：只清 cookie，localStorage 还在',
         await settled(partitioned.executeJavaScript('localStorage.getItem("acceptance-clear")')), '1');
  assert("网页数据：写了 'shadercache'，不报错", await settled(ses.clearStorageData({ storages: ['shadercache'] })), undefined);
  assert('网页数据：storages 里的名字写错，列出能用的',
         String(await settled(ses.clearStorageData({ storages: [/** @type {any} */ ('bogus')] }))).includes('expected one of'), true);
  assert('网页数据：storages 不是数组',
         String(await settled(ses.clearStorageData({ storages: /** @type {any} */ ('cookies') })))
           .startsWith('REJECTED TypeError: clearStorageData: storages must be an array'), true);
  assert('网页数据：origin 不合法', await settled(ses.clearStorageData({ origin: 'nonsense' })),
         'REJECTED TypeError: clearStorageData: the origin is invalid');
  await jar.set({ url: SERVER + '/', name: 'keepcookie', value: '1' });
  const localOriginOutcome = String(await settled(ses.clearStorageData({ origin: SERVER, storages: ['localstorage'] })));
  assert('网页数据：同时给 origin 和 localstorage 拒绝 NotSupportedError 并提示不传 storages',
         localOriginOutcome.startsWith('REJECTED NotSupportedError:') && localOriginOutcome.includes('storages'), true);
  assert('网页数据：同时给 origin、cookies 和 localstorage 也拒绝 NotSupportedError 且不删 cookie',
         String(await settled(ses.clearStorageData({ origin: SERVER, storages: ['cookies', 'localstorage'] })))
           .startsWith('REJECTED NotSupportedError:') &&
         (await jar.get({ url: SERVER + '/', name: 'keepcookie' })).length === 1, true);
  await jar.remove(SERVER + '/', 'keepcookie');
  await ses.clearStorageData({ storages: ['localstorage'] });
  // The system API that clears only web data neither waits until it is done nor notifies: record
  // what an already open page reads right away and one second later, and go by what is measured
  const readClear = () => settled(partitioned.executeJavaScript('localStorage.getItem("acceptance-clear")'));
  const right = await readClear();
  await sleep(1000);
  console.log('  网页数据：实测清网页存的数据之后，已经打开的网页里马上读到 ' + right + '，一秒之后读到 ' + await readClear());
  partitioned.reload();
  await sleep(1000);
  assert('网页数据：清网页存的数据，重新加载之后读不到了', await readClear(), null);
  await jar.set({ url: A, name: 'last', value: '1' });
  await partitioned.executeJavaScript('localStorage.setItem("acceptance-clear", "2")');
  await ses.clearStorageData();
  assert('网页数据：全清，cookie 没了', (await jar.get({ url: A })).length, 0);
  assert('网页数据：全清，localStorage 也没了',
         await settled(partitioned.executeJavaScript('localStorage.getItem("acceptance-clear")')), null);

  // Port-bearing origin: IndexedDB cleared via clearStorageData({ origin, storages }), localStorage cleared via deleteBrowsingDataForSite (without storages)
  await partitioned.loadURL(SERVER + '/ping');
  await partitioned.executeJavaScript(`new Promise((resolve, reject) => {
    const req = indexedDB.open("acceptance-port-db", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("kv");
    req.onsuccess = () => {
      const tx = req.result.transaction("kv", "readwrite");
      tx.objectStore("kv").put("1", "k");
      tx.oncomplete = () => { req.result.close(); resolve("written"); };
      tx.onerror = () => reject(tx.error);
    };
    req.onerror = () => reject(req.error);
  })`);
  await ses.clearStorageData({ origin: SERVER, storages: ['indexdb'] });
  await sleep(1000);
  partitioned.reload();
  await sleep(1000);
  assert('网页数据：按带端口的 origin 清 indexdb，重新加载之后读不到了',
         await settled(partitioned.executeJavaScript(`new Promise((resolve, reject) => {
           const req = indexedDB.open("acceptance-port-db", 1);
           req.onupgradeneeded = () => req.result.createObjectStore("kv");
           req.onsuccess = () => {
             const tx = req.result.transaction("kv", "readonly");
             const g = tx.objectStore("kv").get("k");
             g.onsuccess = () => { const v = g.result ?? null; req.result.close(); resolve(v); };
             g.onerror = () => reject(g.error);
           };
           req.onerror = () => reject(req.error);
         })`)), null);
  await partitioned.executeJavaScript('localStorage.setItem("acceptance-port-clear", "1")');
  await ses.clearStorageData({ origin: SERVER });
  partitioned.reload();
  await sleep(1000);
  assert('网页数据：不写 storages 按带端口的 origin 清，localStorage 也读不到了',
         await settled(partitioned.executeJavaScript('localStorage.getItem("acceptance-port-clear")')), null);

  for (const view of views) view.webContents.close();
  activity.contentView = null;
}
