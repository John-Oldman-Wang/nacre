// Picking and saving photos: activity.pickVisualMedia(), the writing half of
// application.contentResolver (insert / update / delete / write, persisted permissions) and the
// MediaStore constants.
//
// - Saving an image is three calls, Android's own way: insert a row with IS_PENDING = 1, write the
//   bytes, update IS_PENDING to 0. Android 10 and later need no permission for the App's own media.
// - insert / update / delete / write return Promises; wrong arguments reject with TypeError, like
//   read. values is a plain object of column name -> string, number, boolean, null or
//   Uint8Array. write truncates first unless { append: true }.
// - pickVisualMedia(options) shows the system's photo picker (or the file chooser where there is no
//   photo picker) and resolves to the content:// addresses picked; backing out resolves to [].
//   Options are checked on the spot; a second pick on the same activity while one is up throws
//   InvalidStateError.
// - The runner presses the back key ("key back") and picks the newest photo ("photopicker pick").
//   The image this step saves is the newest, so that is the one picked; it is deleted at the end.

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
      (value) => { clearTimeout(timer); resolve(JSON.stringify(value)); },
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

/** @param {import('../main.js').StepContext} ctx */
export async function stepMedia(ctx) {
  const { assert } = ctx;
  console.log('--- 选图存图 ---');
  const activity = ctx.activity;
  if (activity === undefined) {
    assert('有页面', false, true);
    return;
  }

  // ===== MediaStore =====
  const columns = MediaStore.MediaColumns;
  assert('VOLUME_EXTERNAL', MediaStore.VOLUME_EXTERNAL, 'external');
  assert('VOLUME_EXTERNAL_PRIMARY', MediaStore.VOLUME_EXTERNAL_PRIMARY, 'external_primary');
  assert('图片的地址', MediaStore.Images.Media.EXTERNAL_CONTENT_URI, 'content://media/external/images/media');
  assert('视频的地址', MediaStore.Video.Media.EXTERNAL_CONTENT_URI, 'content://media/external/video/media');
  assert('音频的地址', MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, 'content://media/external/audio/media');
  assert('下载的地址', MediaStore.Downloads.EXTERNAL_CONTENT_URI, 'content://media/external/downloads');
  assert('按卷取图片的地址', MediaStore.Images.Media.getContentUri('external_primary'),
         'content://media/external_primary/images/media');
  assert('按卷取文件的地址', MediaStore.Files.getContentUri('external'), 'content://media/external/file');
  assert('DISPLAY_NAME', columns.DISPLAY_NAME, '_display_name');
  assert('MIME_TYPE', columns.MIME_TYPE, 'mime_type');
  assert('RELATIVE_PATH', columns.RELATIVE_PATH, 'relative_path');
  assert('IS_PENDING', columns.IS_PENDING, 'is_pending');
  assert('MediaStore 不能 new', thrown(() => new /** @type {any} */ (MediaStore)()), 'TypeError');

  // ===== Saving an image =====
  const resolver = application.contentResolver;
  const bitmap = Bitmap.createBitmap({ width: 8, height: 8 });
  bitmap.eraseColor('#ff0000');
  const png = await bitmap.compress({ format: 'png' });
  const collection = MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
  const name = 'nacre-acceptance-' + Date.now() + '.png';

  assert('insert 的 values 不是对象：拒绝 TypeError',
         await outcome(resolver.insert(collection, /** @type {any} */ ('x')), 3000), '拒绝 TypeError');
  assert('insert 的列名是空串：拒绝 TypeError',
         await outcome(resolver.insert(collection, { '': 1 }), 3000), '拒绝 TypeError');
  assert('insert 的值是函数：拒绝 TypeError',
         await outcome(resolver.insert(collection, /** @type {any} */ ({ title: () => 1 })), 3000), '拒绝 TypeError');
  assert('insert 不带参数：拒绝 TypeError',
         await outcome(/** @type {any} */ (resolver).insert(), 3000), '拒绝 TypeError');

  const uri = await valueOf(resolver.insert(collection, {
    [columns.DISPLAY_NAME]: name,
    [columns.MIME_TYPE]: 'image/png',
    [columns.RELATIVE_PATH]: 'Pictures/NacreAcceptance',
    [columns.IS_PENDING]: 1,
    // The photo picker orders by the time taken: this makes the saved image the newest one
    [columns.DATE_TAKEN]: Date.now(),
  }), 5000);
  assert('insert 兑现成媒体库的地址', typeof uri === 'string' && uri.startsWith('content://media/'), true);
  if (typeof uri !== 'string') return;

  assert('write 的内容不对：拒绝 TypeError',
         await outcome(resolver.write(uri, /** @type {any} */ (42)), 3000), '拒绝 TypeError');
  assert('write 兑现', await outcome(resolver.write(uri, png), 5000), undefined);
  assert('update 改了 1 条', await outcome(resolver.update(uri, { [columns.IS_PENDING]: 0 }), 5000), '1');
  const back = await valueOf(resolver.read(uri), 5000);
  assert('读回的大小和写的一样', back?.size, png.size);
  assert('getType 是 image/png', resolver.getType(uri), 'image/png');

  await resolver.write(uri, new Uint8Array([1, 2, 3]), { append: true });
  assert('append 接在后面', (await valueOf(resolver.read(uri), 5000))?.size, png.size + 3);
  await resolver.write(uri, png);
  assert('不 append 先清空', (await valueOf(resolver.read(uri), 5000))?.size, png.size);
  await resolver.write(uri, await png.arrayBuffer());
  assert('write 收 ArrayBuffer', (await valueOf(resolver.read(uri), 5000))?.size, png.size);

  // ===== Persisted permissions =====
  assert('persistedUriPermissions 是冻结的数组', Object.isFrozen(resolver.persistedUriPermissions), true);
  assert('read 和 write 都是 false 抛 TypeError',
         thrown(() => resolver.takePersistableUriPermission(uri, { read: false, write: false })), 'TypeError');
  assert('自己存的图没有可以保留的授权：NotAllowedError',
         thrown(() => resolver.takePersistableUriPermission(uri)), 'NotAllowedError');

  // ===== Picking =====
  assert('maxItems 是 0 抛 RangeError', thrown(() => activity.pickVisualMedia({ maxItems: 0 })), 'RangeError');
  assert('maxItems 超过上限抛 RangeError', thrown(() => activity.pickVisualMedia({ maxItems: 1e9 })), 'RangeError');
  assert('mediaType 写错抛 TypeError',
         thrown(() => activity.pickVisualMedia({ mediaType: /** @type {any} */ ('pictures') })), 'TypeError');
  assert('defaultTab 写错抛 TypeError',
         thrown(() => activity.pickVisualMedia({ defaultTab: /** @type {any} */ ('recent') })), 'TypeError');
  assert('accentColor 写错抛 TypeError', thrown(() => activity.pickVisualMedia({ accentColor: '#GGG' })), 'TypeError');

  const cancelled = activity.pickVisualMedia({ mediaType: 'imageOnly' });
  assert('选择器还开着时再选抛 InvalidStateError', thrown(() => activity.pickVisualMedia()), 'InvalidStateError');
  await sleep(2500);
  request('key back');
  assert('退出选择器：兑现成空数组', await outcome(cancelled, 15000), '[]');

  await sleep(1000);
  const picking = activity.pickVisualMedia({ mediaType: 'imageOnly' });
  await sleep(2500);
  request('photopicker pick');
  const picked = await valueOf(picking, 20000);
  assert('选了一张', picked?.length, 1);
  const pickedUri = picked?.[0];
  assert('选回来的是 content:// 地址', typeof pickedUri === 'string' && pickedUri.startsWith('content://'), true);
  if (typeof pickedUri === 'string') {
    assert('选回来的能读，是刚存的那张', (await valueOf(resolver.read(pickedUri), 5000))?.size, png.size);
  }

  // ===== Deleting =====
  assert('delete 删了 1 条', await outcome(resolver.delete(uri), 5000), '1');
  assert('删了以后读：NotFoundError', await outcome(resolver.read(uri), 5000), '拒绝 NotFoundError');
  // The media database treats a row that is gone as one the App has no access to (Java throws
  // SecurityException; measured on Android 17)
  assert('删了以后 update：NotAllowedError', await outcome(resolver.update(uri, { [columns.IS_PENDING]: 0 }), 5000),
         '拒绝 NotAllowedError');
}
