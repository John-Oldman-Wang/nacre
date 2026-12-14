// System camera capture: activity.takePicture(options?).
//
// - stepTakePictureBeforePermissions runs before stepPermissions while CAMERA is declared in the
//   manifest but still denied: validates arguments, sandbox/directory/parent-dir rejections, and
//   verifies NotAllowedError when CAMERA is declared without runtime grant.
// - stepTakePicture runs after stepPermissions (when CAMERA is granted and keptActivity has been
//   destroyed): validates destroyed-activity InvalidStateError, concurrent re-entry rejection,
//   launching the system camera and cancelling via Back (returning null and cleaning up any newly
//   created placeholder file for both default cache path and explicit options.path).

/** @param {() => unknown} fn */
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

/** @param {string} what */
const request = (what) => { console.log('[acceptance] ' + what); };

/**
 * Inspects how a Promise settles: JSON value or "拒绝 <Error.name>".
 * @param {Promise<unknown>} p
 * @param {number} ms
 */
function outcome(p, ms) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve('超时'), ms);
    p.then(
      (value) => { clearTimeout(timer); resolve(JSON.stringify(value)); },
      (err) => { clearTimeout(timer); resolve('拒绝 ' + (err instanceof Error ? err.name : String(err))); },
    );
  });
}

/** @type {Activity | null} */
let keptActivity = null;

/** @param {import('../main.js').StepContext} ctx */
export async function stepTakePictureBeforePermissions(ctx) {
  const { assert, activity } = ctx;
  console.log('--- 拍照（权限未授阶段） ---');
  if (activity === undefined) {
    assert('takePicture 前置：有页面', false, true);
    return;
  }
  keptActivity = activity;

  assert('Activity.prototype.takePicture 是函数', typeof activity.takePicture, 'function');

  // ===== Synchronous receiver & argument checks =====
  assert('非 Activity 调 takePicture 抛 TypeError',
         thrown(() => Activity.prototype.takePicture.call({})), 'TypeError');
  assert('takePicture options 传数字抛 TypeError',
         thrown(() => activity.takePicture(/** @type {any} */ (42))), 'TypeError');
  assert('takePicture options 传数组抛 TypeError',
         thrown(() => activity.takePicture(/** @type {any} */ ([]))), 'TypeError');
  assert('takePicture options 传字符串抛 TypeError',
         thrown(() => activity.takePicture(/** @type {any} */ ('bad'))), 'TypeError');
  assert('takePicture options.path 传空串抛 TypeError',
         thrown(() => activity.takePicture({ path: '' })), 'TypeError');
  assert('takePicture options.path 传数字抛 TypeError',
         thrown(() => activity.takePicture({ path: /** @type {any} */ (123) })), 'TypeError');
  assert('takePicture options.path 传相对路径抛 TypeError',
         thrown(() => activity.takePicture({ path: 'relative/photo.jpg' })), 'TypeError');

  // ===== Async path & permission rejections =====
  assert('takePicture 沙盒外路径拒绝 InvalidAccessError',
         await outcome(activity.takePicture({ path: '/data/local/tmp/nacre-cam.jpg' }), 5000),
         '拒绝 InvalidAccessError');
  assert('takePicture 传已存在目录拒绝 InvalidAccessError',
         await outcome(activity.takePicture({ path: application.fileSystem.cache }), 5000),
         '拒绝 InvalidAccessError');
  assert('takePicture 父目录不存在拒绝 NotFoundError',
         await outcome(activity.takePicture({ path: application.fileSystem.cache + '/no-such-cam-dir/a.jpg' }), 5000),
         '拒绝 NotFoundError');

  // CAMERA is declared in acceptance-android/nacre.config.json and has not been granted yet
  if (application.checkSelfPermission('android.permission.CAMERA') === 'denied') {
    const beforeCache = await application.fileSystem.readDirectory(application.fileSystem.cache);
    assert('声明了 CAMERA 但未授权时 takePicture 拒绝 NotAllowedError',
           await outcome(activity.takePicture(), 5000), '拒绝 NotAllowedError');
    const afterCache = await application.fileSystem.readDirectory(application.fileSystem.cache);
    const leaked = afterCache.filter((n) => n.startsWith('nacre-camera-') && !beforeCache.includes(n));
    assert('权限拒绝后 cache 无残留拍照占位文件', leaked.length, 0);
  }
}

/** @param {import('../main.js').StepContext} ctx */
export async function stepTakePicture(ctx) {
  const { assert, activity } = ctx;
  console.log('--- 拍照 ---');
  if (activity === undefined) {
    assert('takePicture：有页面', false, true);
    return;
  }

  // Destroyed activity check (keptActivity was closed during stepPermissions)
  if (keptActivity !== null) {
    assert('已销毁的页面调 takePicture 抛 InvalidStateError',
           thrown(() => keptActivity?.takePicture()), 'InvalidStateError');
  }

  // Ensure CAMERA permission is granted (stepPermissions already granted it)
  assert('拍照前 CAMERA 权限已授予',
         application.checkSelfPermission('android.permission.CAMERA'), 'granted');

  // Default cache output path + concurrent re-entry check + cancel via Back
  const cacheBefore = await application.fileSystem.readDirectory(application.fileSystem.cache);
  const capture1 = activity.takePicture();
  assert('相机打开期间再调 takePicture 抛 InvalidStateError',
         thrown(() => activity.takePicture()), 'InvalidStateError');

  await sleep(1500);
  request('key back');
  const res1 = await outcome(capture1, 8000);
  if (res1 === '拒绝 NotSupportedError') {
    console.log('! 设备上没有相机应用，真机取消拍照未验证');
    return;
  }
  assert('默认路径调起系统相机后按 Back 取消返回 null', res1, 'null');

  const cacheAfter = await application.fileSystem.readDirectory(application.fileSystem.cache);
  const leftoverDefault = cacheAfter.filter((n) => n.startsWith('nacre-camera-') && !cacheBefore.includes(n));
  assert('取消默认路径拍照后清理占位文件', leftoverDefault.length, 0);

  // Explicit options.path + cancel cleanup
  const customPath = application.fileSystem.cache + '/acceptance-custom-photo.jpg';
  try { await application.fileSystem.remove(customPath); } catch {}
  const capture2 = activity.takePicture({ path: customPath });
  await sleep(1500);
  request('key back');
  const res2 = await outcome(capture2, 8000);
  assert('指定 path 调起系统相机后按 Back 取消返回 null', res2, 'null');

  let customExists = true;
  try {
    await application.fileSystem.stat(customPath);
  } catch (err) {
    customExists = !(err instanceof DOMException && err.name === 'NotFoundError');
  }
  assert('取消指定 path 拍照后新建占位文件已清理', customExists, false);
}
