// Location: application.locationManager (LocationManager) and ALocation.
//
// - application.locationManager is one per process and cannot be created with new. The provider
//   names are Java's static constants (LocationManager.GPS_PROVIDER is 'gps').
// - isLocationEnabled asks the system on every read; locationenabledchange and providerschange are
//   plain Events, dispatched on the next turn.
// - Without the location permission getLastKnownLocation and requestLocationUpdates throw
//   NotAllowedError, getCurrentLocation rejects with it. The runner revokes every declared
//   permission before the run; this step grants the two location permissions from outside
//   ("grant-permission").
// - requestLocationUpdates(provider, request) starts updates; asking again for the same provider
//   changes them; removeUpdates(provider) stops them. Positions arrive as locationchange
//   (LocationChangeEvent: provider, locations) on the manager.
// - The runner feeds positions through a test provider that stands in for gps ("location set <lat>
//   <lng>"), switches the system's location setting ("location enabled on|off", restored when the
//   script exits) and removes the test provider ("location reset", also done when the script
//   exits).
// - new ALocation(init) is a frozen value; distanceTo / bearingTo / ALocation.distanceBetween are
//   computed in JS with Java's WGS84 formula.

/**
 * What was thrown: "没抛" (not thrown) if nothing was thrown, otherwise the error's name
 * @param {() => unknown} fn
 */
function thrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name : typeof err;
  }
}

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Waits until fn() is true, for at most ms milliseconds. true if it became true
 * @param {() => boolean} fn @param {number} ms
 */
async function waitFor(fn, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (fn()) return true;
    await sleep(50);
  }
  return fn();
}

/** @param {string} what */
const request = (what) => { console.log('[acceptance] ' + what); };

/**
 * How a promise settled, as text: the value as JSON, "拒绝 <error name>", or "超时" after ms
 * @param {Promise<unknown>} p @param {number} ms
 * @returns {Promise<string>}
 */
function outcome(p, ms) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve('超时'), ms);
    p.then(
      (value) => { clearTimeout(timer); resolve(value instanceof ALocation ? 'ALocation' : JSON.stringify(value)); },
      (err) => { clearTimeout(timer); resolve('拒绝 ' + (err instanceof Error ? err.name : String(err))); },
    );
  });
}

/**
 * The value a promise fulfilled with, or undefined when it rejected or took longer than ms
 * @template T
 * @param {Promise<T>} p @param {number} ms
 * @returns {Promise<T | undefined>}
 */
function valueOf(p, ms) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(undefined), ms);
    p.then(
      (value) => { clearTimeout(timer); resolve(value); },
      () => { clearTimeout(timer); resolve(undefined); },
    );
  });
}

const FINE = 'android.permission.ACCESS_FINE_LOCATION';
const COARSE = 'android.permission.ACCESS_COARSE_LOCATION';

// Two places about 1067 km apart; Beijing is to the north-northwest of Shanghai
const SHANGHAI = { latitude: 31.2304, longitude: 121.4737 };
const BEIJING = { latitude: 39.9042, longitude: 116.4074 };

/**
 * Whether a location is within about 10 m of a place
 * @param {ALocation | null | undefined} location @param {{ latitude: number, longitude: number }} place
 */
const near = (location, place) => location != null &&
  Math.abs(location.latitude - place.latitude) < 1e-4 && Math.abs(location.longitude - place.longitude) < 1e-4;

/** @param {import('../main.js').StepContext} ctx */
export async function stepLocation(ctx) {
  const { assert } = ctx;
  console.log('--- 定位 ---');
  const sdk = Build.VERSION.SDK_INT;

  // ===== ALocation, the value =====
  const shanghai = new ALocation({ provider: 'test', ...SHANGHAI });
  assert('ALocation 是冻结的', Object.isFrozen(shanghai), true);
  assert('provider 读回', shanghai.provider, 'test');
  assert('latitude 读回', shanghai.latitude, SHANGHAI.latitude);
  assert('longitude 读回', shanghai.longitude, SHANGHAI.longitude);
  assert('accuracy 没给是 null', shanghai.accuracy, null);
  assert('altitude 没给是 null', shanghai.altitude, null);
  assert('speed 没给是 null', shanghai.speed, null);
  assert('elapsedRealtime 没给是 null', shanghai.elapsedRealtime, null);
  assert('time 没给是 0', shanghai.time, 0);
  assert('isMock 没给是 false', shanghai.isMock, false);
  assert('不带参数也能建，provider 是 null', new ALocation().provider, null);
  assert('经纬度不是有限数抛 TypeError', thrown(() => new ALocation({ latitude: NaN })), 'TypeError');
  assert('成员只读：写了抛 TypeError', thrown(() => { /** @type {any} */ (shanghai).latitude = 0; }), 'TypeError');

  const distance = shanghai.distanceTo(BEIJING);
  assert('上海到北京约 1067 公里', distance > 1060000 && distance < 1075000, true);
  const bearing = shanghai.bearingTo(BEIJING);
  assert('北京在上海的西北偏北', bearing < -20 && bearing > -40, true);
  assert('到自己的距离是 0', shanghai.distanceTo(shanghai), 0);
  const between = ALocation.distanceBetween(SHANGHAI, BEIJING);
  assert('distanceBetween 的距离和 distanceTo 一样', between.distance, distance);
  assert('distanceBetween 的起始方位和 bearingTo 一样', between.initialBearing, bearing);
  assert('distanceBetween 有终点的方位', typeof between.finalBearing, 'number');
  assert('distanceTo 的参数不对抛 TypeError', thrown(() => shanghai.distanceTo(/** @type {any} */ ({}))), 'TypeError');

  // ===== LocationManager =====
  const manager = application.locationManager;
  assert('locationManager 是 LocationManager', manager instanceof LocationManager, true);
  assert('locationManager 每次读是同一个', application.locationManager === manager, true);
  assert('LocationManager 不能 new', thrown(() => new /** @type {any} */ (LocationManager)()), 'TypeError');
  assert('GPS_PROVIDER', LocationManager.GPS_PROVIDER, 'gps');
  assert('NETWORK_PROVIDER', LocationManager.NETWORK_PROVIDER, 'network');
  assert('PASSIVE_PROVIDER', LocationManager.PASSIVE_PROVIDER, 'passive');
  if (sdk >= 31) assert('FUSED_PROVIDER', LocationManager.FUSED_PROVIDER, 'fused');
  assert('isLocationEnabled 是布尔', typeof manager.isLocationEnabled, 'boolean');
  const providers = manager.getProviders();
  assert('getProviders 是冻结的数组', Object.isFrozen(providers), true);
  assert('getProviders 里有 passive', providers.includes('passive'), true);
  assert('enabledOnly 的是全部的一部分',
         manager.getProviders({ enabledOnly: true }).every((p) => providers.includes(p)), true);
  assert('isProviderEnabled 是布尔', typeof manager.isProviderEnabled('gps'), 'boolean');
  assert('isProviderEnabled 给空串抛 TypeError', thrown(() => manager.isProviderEnabled('')), 'TypeError');
  assert('isProviderEnabled 不认识的 provider 抛 TypeError',
         thrown(() => manager.isProviderEnabled('nacre-nothing')), 'TypeError');
  if (sdk >= 31) {
    // Android 12 and later have it
    const m = /** @type {Required<LocationManager>} */ (manager);
    assert('hasProvider 认 passive', m.hasProvider('passive'), true);
    assert('hasProvider 不认编的名字', m.hasProvider('nacre-nothing'), false);
    assert('hasProvider 给空串抛 TypeError', thrown(() => m.hasProvider('')), 'TypeError');
  }

  // ===== Without the permission =====
  assert('一开始没有精确定位权限', application.checkSelfPermission(FINE), 'denied');
  assert('没权限时 getLastKnownLocation 抛 NotAllowedError',
         thrown(() => manager.getLastKnownLocation('gps')), 'NotAllowedError');
  assert('没权限时 getCurrentLocation 拒绝成 NotAllowedError',
         await outcome(manager.getCurrentLocation('gps'), 5000), '拒绝 NotAllowedError');
  assert('没权限时 requestLocationUpdates 抛 NotAllowedError',
         thrown(() => manager.requestLocationUpdates('gps', { interval: 1000 })), 'NotAllowedError');

  request('grant-permission ' + COARSE);
  request('grant-permission ' + FINE);
  assert('从外面给了精确定位权限', await waitFor(() => application.checkSelfPermission(FINE) === 'granted', 10000), true);

  // ===== Arguments =====
  assert('不认识的 provider 抛 TypeError', thrown(() => manager.getLastKnownLocation('nacre-nothing')), 'TypeError');
  assert('getCurrentLocation 不认识的 provider 抛 TypeError',
         thrown(() => manager.getCurrentLocation('nacre-nothing')), 'TypeError');
  assert('requestLocationUpdates 没有 interval 抛 TypeError',
         thrown(() => manager.requestLocationUpdates('gps', /** @type {any} */ ({}))), 'TypeError');
  assert('interval 是负的抛 RangeError',
         thrown(() => manager.requestLocationUpdates('gps', { interval: -1 })), 'RangeError');
  // Web IDL: null is 0
  assert('interval 给 null 当成 0，不抛',
         thrown(() => manager.requestLocationUpdates('gps', { interval: /** @type {any} */ (null) })), '没抛');
  manager.removeUpdates('gps');
  assert('quality 写错抛 TypeError',
         thrown(() => manager.requestLocationUpdates('gps', { interval: 1000, quality: /** @type {any} */ ('best') })),
         'TypeError');
  if (sdk < 31) {
    assert('11 上 quality 抛 NotSupportedError',
           thrown(() => manager.requestLocationUpdates('gps', { interval: 1000, quality: 'highAccuracy' })),
           'NotSupportedError');
  }
  const aborted = new AbortController();
  aborted.abort();
  const early = manager.getCurrentLocation('gps', { signal: aborted.signal });
  assert('signal 已经中止：拒绝成 signal.reason',
         await early.then(() => false, (err) => err === aborted.signal.reason), true);

  // ===== Positions from the test provider =====
  request('location set ' + SHANGHAI.latitude + ' ' + SHANGHAI.longitude);
  await sleep(1500);
  const current = await valueOf(manager.getCurrentLocation('gps'), 20000);
  assert('getCurrentLocation 兑现成 ALocation', current instanceof ALocation, true);
  assert('getCurrentLocation 是上海', near(current, SHANGHAI), true);
  if (current) {
    assert('provider 是 gps', current.provider, 'gps');
    assert('测试的位置是模拟的', current.isMock, true);
    assert('time 是刚才', Math.abs(current.time - Date.now()) < 60000, true);
    assert('elapsedRealtime 在 performance.now() 的钟上',
           current.elapsedRealtime !== null && Math.abs(current.elapsedRealtime - performance.now()) < 60000, true);
    assert('accuracy 是数', typeof current.accuracy, 'number');
  }
  assert('getLastKnownLocation 是上海', near(manager.getLastKnownLocation('gps'), SHANGHAI), true);

  /** @type {LocationChangeEvent[]} */
  const seen = [];
  /** @param {LocationChangeEvent} e */
  const onLocation = (e) => { seen.push(e); };
  manager.addEventListener('locationchange', onLocation);
  manager.requestLocationUpdates('gps', { interval: 500 });
  request('location set ' + BEIJING.latitude + ' ' + BEIJING.longitude);
  assert('10 秒内收到北京', await waitFor(() => seen.some((e) => e.locations.some((l) => near(l, BEIJING))), 10000), true);
  const e = seen.find((x) => x.locations.some((l) => near(l, BEIJING)));
  if (e) {
    assert('locationchange 是 LocationChangeEvent', e instanceof LocationChangeEvent, true);
    assert('locationchange 发在 locationManager 上', e.target === manager, true);
    assert('locationchange 的 provider', e.provider, 'gps');
    assert('locations 是冻结的数组', Object.isFrozen(e.locations), true);
    assert('locationchange 不可取消', e.cancelable, false);
  }
  manager.requestLocationUpdates('gps', { interval: 200, minUpdateDistance: 0 });
  assert('同一个 provider 再要一次不抛', true, true);
  manager.removeUpdates('gps');
  assert('没在收时 removeUpdates 不抛', thrown(() => manager.removeUpdates('network')), '没抛');
  await sleep(500);
  const count = seen.length;
  request('location set ' + SHANGHAI.latitude + ' ' + SHANGHAI.longitude);
  await sleep(2500);
  assert('removeUpdates 之后不再收到', seen.length, count);
  manager.removeEventListener('locationchange', onLocation);

  // ===== The system's location setting =====
  let enabledChanges = 0;
  let providerChanges = 0;
  const onEnabled = () => { enabledChanges++; };
  const onProviders = () => { providerChanges++; };
  manager.addEventListener('locationenabledchange', onEnabled);
  manager.addEventListener('providerschange', onProviders);
  request('location enabled off');
  assert('关了位置信息：收到 locationenabledchange', await waitFor(() => enabledChanges > 0, 10000), true);
  assert('关了以后 isLocationEnabled 是 false', manager.isLocationEnabled, false);
  assert('关了位置信息：收到 providerschange', await waitFor(() => providerChanges > 0, 10000), true);
  const before = enabledChanges;
  request('location enabled on');
  assert('开了位置信息：又收到 locationenabledchange', await waitFor(() => enabledChanges > before, 10000), true);
  assert('开了以后 isLocationEnabled 是 true', manager.isLocationEnabled, true);
  manager.removeEventListener('locationenabledchange', onEnabled);
  manager.removeEventListener('providerschange', onProviders);
  request('location reset');
}
