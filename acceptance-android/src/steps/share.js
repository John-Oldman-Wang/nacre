// System share sheet: activity.canShare() and activity.share() with text, URL, and
// FileProvider-backed local files.
//
// - canShare(options): validates options (throws TypeError if missing/non-object); returns false
//   when no text/url/non-empty files are provided or when any file path is missing, is a directory,
//   or lies outside shareable app sandbox roots (files, cache, external files, external cache);
//   returns true when shareable.
// - share(options): rejects with TypeError for invalid options or empty content, InvalidStateError
//   when the activity is destroyed / not resumed / another share sheet is already open,
//   NotFoundError when a file is missing, InvalidAccessError when a file is a directory or outside
//   shareable sandbox roots.
// - FileProvider content:// URIs, Intent action/MIME/ClipData/extras, and ContentResolver readback
//   are verified via the internal inspection symbol helper and application.contentResolver.
// - Kept destroyed activity is checked in stepShareAfterClose after stepPermissions closes it.

/**
 * What was thrown: "没抛" (not thrown) if nothing was thrown, otherwise the error's name.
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
 * How a promise settled: JSON string on fulfillment, "拒绝 <error name>" on rejection, or "超时".
 * @param {Promise<unknown>} p
 * @param {number} ms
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

/** @type {Activity | null} */
let keptActivity = null;

/** @param {import('../main.js').StepContext} ctx */
export async function stepShare(ctx) {
  const { assert, activity } = ctx;
  console.log('--- 系统分享 ---');
  if (activity === undefined) {
    assert('有页面', false, true);
    return;
  }
  keptActivity = activity;

  assert('Activity.prototype.canShare 是函数', typeof activity.canShare, 'function');
  assert('Activity.prototype.share 是函数', typeof activity.share, 'function');

  // ===== canShare: validation & basic text/url =====
  assert('canShare 不传参数抛 TypeError',
         thrown(() => /** @type {any} */ (activity).canShare()), 'TypeError');
  assert('canShare 传 null 抛 TypeError',
         thrown(() => activity.canShare(/** @type {any} */ (null))), 'TypeError');
  assert('canShare 传 undefined 抛 TypeError',
         thrown(() => activity.canShare(/** @type {any} */ (undefined))), 'TypeError');
  assert('canShare 传数字抛 TypeError',
         thrown(() => activity.canShare(/** @type {any} */ (42))), 'TypeError');
  assert('canShare 传数组抛 TypeError',
         thrown(() => activity.canShare(/** @type {any} */ ([]))), 'TypeError');
  assert('canShare 的 this 不是 Activity 抛 TypeError',
         thrown(() => Activity.prototype.canShare.call({}, { text: 'hi' })), 'TypeError');
  assert('canShare 的 files 不是数组抛 TypeError',
         thrown(() => activity.canShare({ files: /** @type {any} */ ('/tmp/a.txt') })), 'TypeError');
  assert('canShare 的 files 项是数字抛 TypeError',
         thrown(() => activity.canShare({ files: [/** @type {any} */ (123)] })), 'TypeError');
  assert('canShare 的 files 项是空串抛 TypeError',
         thrown(() => activity.canShare({ files: [''] })), 'TypeError');
  assert('canShare 的 files 项缺少 path 抛 TypeError',
         thrown(() => activity.canShare({ files: [/** @type {any} */ ({})] })), 'TypeError');
  assert('canShare 的 files 项 mimeType 为空串抛 TypeError',
         thrown(() => activity.canShare({ files: [{ path: '/tmp/a.txt', mimeType: '' }] })), 'TypeError');

  assert('canShare 空对象返回 false', activity.canShare({}), false);
  assert('canShare 空 text 返回 false', activity.canShare({ text: '' }), false);
  assert('canShare 空 url 返回 false', activity.canShare({ url: '' }), false);
  assert('canShare 只有 title/subject 返回 false',
         activity.canShare({ title: 'Title', subject: 'Subject', chooserTitle: 'Chooser' }), false);
  assert('canShare 空 files 数组返回 false', activity.canShare({ files: [] }), false);

  assert('canShare 只有 text 返回 true', activity.canShare({ text: 'Hello Nacre' }), true);
  assert('canShare 只有 url 返回 true', activity.canShare({ url: 'https://nacrejs.org' }), true);
  assert('canShare text + url + 元数据返回 true',
         activity.canShare({
           text: 'Check this out',
           url: 'https://nacrejs.org',
           title: 'Nacre',
           subject: 'Nacre link',
           chooserTitle: 'Share link',
         }), true);

  // ===== Prepare sandbox files =====
  const fs = application.fileSystem;
  const filesRoot = fs.files + '/acceptance-share';
  const cacheRoot = fs.cache + '/acceptance-share';
  const noBackupFile = fs.noBackupFiles + '/acceptance-share-secret.txt';
  if (await fs.exists(filesRoot)) await fs.remove(filesRoot);
  if (await fs.exists(cacheRoot)) await fs.remove(cacheRoot);
  if (await fs.exists(noBackupFile)) await fs.remove(noBackupFile);

  await fs.makeDirectory(filesRoot + '/subdir');
  await fs.makeDirectory(cacheRoot);

  const textFile = filesRoot + '/note.txt';
  await fs.writeText(textFile, 'Hello Nacre Share');

  const binFile = filesRoot + '/blob.nacrebin';
  await fs.writeBytes(binFile, new Blob([new Uint8Array([10, 20, 30, 40])]));

  const bitmap = Bitmap.createBitmap({ width: 8, height: 8 });
  bitmap.eraseColor('#00aa88');
  const pngBlob = await bitmap.compress({ format: 'png' });
  const pngFile = cacheRoot + '/icon.png';
  await fs.writeBytes(pngFile, pngBlob);

  const jpgFile = cacheRoot + '/photo.jpg';
  await fs.writeBytes(jpgFile, new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])]));

  await fs.writeText(noBackupFile, 'secret');

  const subdir = filesRoot + '/subdir';
  const missingFile = filesRoot + '/does-not-exist.txt';
  const outsideFile = '/etc/hosts';
  const traversalFile = fs.files + '/../no_backup/acceptance-share-secret.txt';

  // ===== canShare: files =====
  assert('canShare files/ 下的文本文件返回 true', activity.canShare({ files: [textFile] }), true);
  assert('canShare cache/ 下的图片文件返回 true', activity.canShare({ files: [pngFile] }), true);
  assert('canShare ShareFile 对象返回 true',
         activity.canShare({ files: [{ path: textFile, mimeType: 'text/plain', name: 'shared-note.txt' }] }), true);
  assert('canShare 多个有效文件返回 true', activity.canShare({ files: [textFile, pngFile] }), true);
  assert('canShare 混合 string 和 ShareFile 返回 true',
         activity.canShare({ files: [textFile, { path: pngFile, mimeType: 'image/png' }] }), true);

  assert('canShare 不存在的文件返回 false', activity.canShare({ files: [missingFile] }), false);
  assert('canShare 目录返回 false', activity.canShare({ files: [subdir] }), false);
  assert('canShare 沙盒外路径返回 false', activity.canShare({ files: [outsideFile] }), false);
  assert('canShare noBackupFiles 路径返回 false', activity.canShare({ files: [noBackupFile] }), false);
  assert('canShare 路径穿越到 noBackupFiles 返回 false', activity.canShare({ files: [traversalFile] }), false);
  assert('canShare 包含无效文件的多文件返回 false', activity.canShare({ files: [textFile, missingFile] }), false);

  // ===== share: synchronous validation & file rejections (no chooser launched) =====
  assert('share 不传参数拒绝 TypeError',
         await outcome(/** @type {any} */ (activity).share(), 3000), '拒绝 TypeError');
  assert('share 传 null 拒绝 TypeError',
         await outcome(activity.share(/** @type {any} */ (null)), 3000), '拒绝 TypeError');
  assert('share 传数字拒绝 TypeError',
         await outcome(activity.share(/** @type {any} */ (42)), 3000), '拒绝 TypeError');
  assert('share 传数组拒绝 TypeError',
         await outcome(activity.share(/** @type {any} */ ([])), 3000), '拒绝 TypeError');
  assert('share 的 this 不是 Activity 拒绝 TypeError',
         await outcome(Activity.prototype.share.call({}, { text: 'hi' }), 3000), '拒绝 TypeError');
  assert('share 空对象拒绝 TypeError',
         await outcome(activity.share({}), 3000), '拒绝 TypeError');
  assert('share 空 text 拒绝 TypeError',
         await outcome(activity.share({ text: '' }), 3000), '拒绝 TypeError');
  assert('share 空 files 数组拒绝 TypeError',
         await outcome(activity.share({ files: [] }), 3000), '拒绝 TypeError');
  assert('share files 项 mimeType 为空串拒绝 TypeError',
         await outcome(activity.share({ files: [{ path: textFile, mimeType: '' }] }), 3000), '拒绝 TypeError');

  assert('share 不存在的文件拒绝 NotFoundError',
         await outcome(activity.share({ files: [missingFile] }), 3000), '拒绝 NotFoundError');
  assert('share 目录拒绝 InvalidAccessError',
         await outcome(activity.share({ files: [subdir] }), 3000), '拒绝 InvalidAccessError');
  assert('share 沙盒外路径拒绝 InvalidAccessError',
         await outcome(activity.share({ files: [outsideFile] }), 3000), '拒绝 InvalidAccessError');
  assert('share noBackupFiles 路径拒绝 InvalidAccessError',
         await outcome(activity.share({ files: [noBackupFile] }), 3000), '拒绝 InvalidAccessError');
  assert('share 路径穿越拒绝 InvalidAccessError',
         await outcome(activity.share({ files: [traversalFile] }), 3000), '拒绝 InvalidAccessError');
  assert('share 多文件含缺失文件拒绝 NotFoundError',
         await outcome(activity.share({ files: [textFile, missingFile] }), 3000), '拒绝 NotFoundError');
  assert('share 多文件含沙盒外路径拒绝 InvalidAccessError',
         await outcome(activity.share({ files: [textFile, outsideFile] }), 3000), '拒绝 InvalidAccessError');

  // ===== FileProvider URI & Intent inspection =====
  const inspect = /** @type {any} */ (activity)[Symbol.for('nacre.share.inspect')];
  assert('内部检视 helper 存在', typeof inspect, 'function');
  if (typeof inspect === 'function') {
    const textSpec = inspect.call(activity, {
      text: 'Hello',
      url: 'https://nacrejs.org',
      title: 'Greeting',
      subject: 'Subj',
      chooserTitle: 'Share via',
    });
    assert('纯文本+URL：action 是 ACTION_SEND', textSpec.action, 'android.intent.action.SEND');
    assert('纯文本+URL：type 是 text/plain', textSpec.type, 'text/plain');
    assert('纯文本+URL：EXTRA_TEXT 合并换行', textSpec.text, 'Hello\nhttps://nacrejs.org');
    assert('纯文本+URL：EXTRA_TITLE', textSpec.title, 'Greeting');
    assert('纯文本+URL：EXTRA_SUBJECT', textSpec.subject, 'Subj');
    assert('纯文本+URL：chooserTitle', textSpec.chooserTitle, 'Share via');
    assert('纯文本+URL：无 URI', textSpec.uris.length, 0);

    const singleFileSpec = inspect.call(activity, {
      files: [{ path: textFile, name: 'custom-note.txt' }],
    });
    const expectedPrefix = 'content://' + application.packageName + '.nacre.fileprovider/';
    assert('单文件：action 是 ACTION_SEND', singleFileSpec.action, 'android.intent.action.SEND');
    assert('单文件：推断 MIME 为 text/plain', singleFileSpec.type, 'text/plain');
    assert('单文件：开启 FLAG_GRANT_READ_URI_PERMISSION', singleFileSpec.grantReadPermission, true);
    assert('单文件：ClipData 有 1 项', singleFileSpec.clipItemCount, 1);
    assert('单文件：URI 使用 ShareFileProvider',
           typeof singleFileSpec.uris[0] === 'string' && singleFileSpec.uris[0].startsWith(expectedPrefix), true);
    assert('单文件：自定义 name 进入 displayName',
           singleFileSpec.uris[0].includes('displayName=custom-note.txt'), true);

    const readBack = await application.contentResolver.read(singleFileSpec.uris[0]);
    assert('ContentResolver 能读回 FileProvider URI 内容', await readBack.text(), 'Hello Nacre Share');
    assert('ContentResolver.getType 返回 text/plain',
           application.contentResolver.getType(singleFileSpec.uris[0]), 'text/plain');

    const unknownSpec = inspect.call(activity, { files: [binFile] });
    assert('未知扩展名默认 application/octet-stream', unknownSpec.type, 'application/octet-stream');

    const overrideSpec = inspect.call(activity, {
      files: [{ path: binFile, mimeType: 'application/x-nacre-test' }],
    });
    assert('显式 mimeType 覆盖推断类型', overrideSpec.type, 'application/x-nacre-test');

    const sameMimeSpec = inspect.call(activity, { files: [pngFile, pngFile] });
    assert('多文件同类型：action 是 ACTION_SEND_MULTIPLE',
           sameMimeSpec.action, 'android.intent.action.SEND_MULTIPLE');
    assert('多文件同类型：type 保持 image/png', sameMimeSpec.type, 'image/png');
    assert('多文件同类型：ClipData 有 2 项', sameMimeSpec.clipItemCount, 2);

    const imageWildSpec = inspect.call(activity, { files: [pngFile, jpgFile] });
    assert('多图片不同子类型：type 为 image/*', imageWildSpec.type, 'image/*');

    const mixedSpec = inspect.call(activity, { files: [pngFile, textFile] });
    assert('多文件完全不同类型：type 为 */*', mixedSpec.type, '*/*');
    assert('多文件第二个 URI 也能通过 ContentResolver 读回',
           await (await application.contentResolver.read(mixedSpec.uris[0])).arrayBuffer()
             .then((b) => b.byteLength),
           pngBlob.size);
  }

  // ===== Live chooser & concurrent share rejection & back cancel =====
  const sharing = activity.share({ text: 'Nacre acceptance share', chooserTitle: 'Share' });
  assert('share 返回 Promise', sharing instanceof Promise, true);
  assert('分享窗开着时再分享拒绝 InvalidStateError',
         await outcome(activity.share({ text: 'second' }), 3000), '拒绝 InvalidStateError');
  await sleep(2500);
  request('key back');
  assert('按返回键关闭分享窗兑现 {completed:false,target:null}',
         await outcome(sharing, 15000), '{"completed":false,"target":null}');

  // Clean up test files
  await fs.remove(filesRoot);
  await fs.remove(cacheRoot);
  await fs.remove(noBackupFile);
}

/** @param {import('../main.js').StepContext} ctx */
export async function stepShareAfterClose(ctx) {
  const { assert } = ctx;
  console.log('--- 系统分享（页面销毁后） ---');
  if (keptActivity === null) {
    assert('拿到了销毁前的页面', false, true);
    return;
  }
  assert('页面销毁后 canShare 合法选项返回 false', keptActivity.canShare({ text: 'after destroy' }), false);
  assert('页面销毁后 canShare 非法参数仍抛 TypeError',
         thrown(() => keptActivity?.canShare(/** @type {any} */ (null))), 'TypeError');
  assert('页面销毁后 share 拒绝 InvalidStateError',
         await outcome(keptActivity.share({ text: 'after destroy' }), 3000), '拒绝 InvalidStateError');
  keptActivity = null;
}
