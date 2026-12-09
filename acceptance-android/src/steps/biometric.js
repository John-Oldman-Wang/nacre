// Biometric authentication: application.biometricManager (BiometricManager) and BiometricPrompt.
//
// - application.biometricManager is one per process and cannot be created with new.
//   canAuthenticate(authenticators) answers synchronously: 'success' or one of the 'error…' names
//   (Java's BIOMETRIC_* without the prefix). authenticators is an array of 'biometricStrong' /
//   'biometricWeak' / 'deviceCredential' ('identityCheck' from Android 16); empty is a
//   RangeError, a name it does not know a TypeError listing the names.
//   getStrings (Android 12 and later) gives a frozen { buttonLabel, promptMessage, settingName };
//   getLastAuthenticationTime (Android 15 and later) gives a time on the performance.now() clock or
//   null, and only takes 'biometricStrong' / 'deviceCredential'.
// - new BiometricPrompt(options): every member is read-only and reads back what was written. title
//   is required; negativeButtonText is required unless 'deviceCredential' is allowed, and not allowed
//   with it. allowedAuthenticators defaults to ['biometricWeak'], isConfirmationRequired to true.
// - prompt.authenticate(activity, { signal }) shows the system's dialog and resolves to a frozen
//   { authenticationType }. It rejects with a DOMException whose cause is an Error named
//   'BiometricPromptError' with a code: the negative button and the back key are NotAllowedError
//   ('negativeButton' / 'userCanceled'); nothing enrolled is NotSupportedError; an aborted signal
//   rejects with signal.reason. A second call while the dialog is up throws InvalidStateError.
// - This App declares android.permission.USE_BIOMETRIC; the manifest is fixed for the run, so the
//   "not declared" TypeError is not checked here. A real finger or face cannot be given on a
//   phone the runner drives, so a successful authentication, authenticationfailed and
//   authenticationhelp are not checked here: the runner taps the dialog's negative button
//   ("tap <text>") and presses the back key.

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

/**
 * The message of what was thrown, or "没抛"
 * @param {() => unknown} fn
 */
function thrownMessage(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.message : String(err);
  }
}

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** @param {string} what */
const request = (what) => { console.log('[acceptance] ' + what); };

/**
 * How a promise settled: { value } when it fulfilled, { error } when it rejected, { timeout: true }
 * after ms
 * @param {Promise<unknown>} p @param {number} ms
 * @returns {Promise<{ value?: unknown, error?: unknown, timeout?: boolean }>}
 */
function settle(p, ms) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve({ timeout: true }), ms);
    p.then(
      (value) => { clearTimeout(timer); resolve({ value }); },
      (error) => { clearTimeout(timer); resolve({ error }); },
    );
  });
}

/**
 * A rejection as text: "<name> <cause name> <cause code>", or what happened instead
 * @param {{ value?: unknown, error?: unknown, timeout?: boolean }} r
 */
function rejection(r) {
  if (r.timeout) return '超时';
  if (!('error' in r)) return '兑现了 ' + JSON.stringify(r.value);
  const err = r.error;
  if (!(err instanceof Error)) return '拒绝的不是 Error';
  const cause = /** @type {{ cause?: unknown }} */ (err).cause;
  if (!(cause instanceof Error)) return err.name + ' 没有 cause';
  return err.name + ' ' + cause.name + ' ' + String(/** @type {{ code?: unknown }} */ (cause).code);
}

const RESULTS = ['success', 'errorHwUnavailable', 'errorNoneEnrolled', 'errorNoHardware',
  'errorSecurityUpdateRequired', 'errorIdentityCheckNotActive', 'errorNotEnabledForApps'];

/** @param {import('../main.js').StepContext} ctx */
export async function stepBiometric(ctx) {
  const { assert } = ctx;
  console.log('--- 生物识别 ---');
  const activity = ctx.activity;
  if (activity === undefined) {
    assert('有页面', false, true);
    return;
  }
  const sdk = Build.VERSION.SDK_INT;

  // ===== BiometricManager =====
  const manager = application.biometricManager;
  assert('biometricManager 是 BiometricManager', manager instanceof BiometricManager, true);
  assert('biometricManager 每次读是同一个', application.biometricManager === manager, true);
  assert('BiometricManager 不能 new', thrown(() => new /** @type {any} */ (BiometricManager)()), 'TypeError');

  const weak = manager.canAuthenticate(['biometricWeak']);
  console.log('  这台手机 canAuthenticate([biometricWeak]) = ' + weak);
  assert('canAuthenticate 给的是认识的结果', RESULTS.includes(weak), true);
  assert('canAuthenticate 认 deviceCredential', RESULTS.includes(manager.canAuthenticate(['deviceCredential'])), true);
  assert('canAuthenticate 可以组合',
         RESULTS.includes(manager.canAuthenticate(['biometricStrong', 'deviceCredential'])), true);
  assert('canAuthenticate 收任何可迭代的对象',
         manager.canAuthenticate(new Set(/** @type {const} */ (['biometricWeak']))), weak);
  assert('canAuthenticate 空数组抛 RangeError', thrown(() => manager.canAuthenticate([])), 'RangeError');
  assert('canAuthenticate 名字写错抛 TypeError',
         thrown(() => manager.canAuthenticate(/** @type {any} */ (['face']))), 'TypeError');
  assert('canAuthenticate 写错时列出可选值',
         thrownMessage(() => manager.canAuthenticate(/** @type {any} */ (['face']))).includes('biometricStrong'), true);
  assert('canAuthenticate 给字符串抛 TypeError',
         thrown(() => manager.canAuthenticate(/** @type {any} */ ('biometricWeak'))), 'TypeError');
  assert('canAuthenticate 不带参数抛 TypeError',
         thrown(() => /** @type {any} */ (manager).canAuthenticate()), 'TypeError');
  if (sdk >= 36) {
    assert('16 起认 identityCheck', RESULTS.includes(manager.canAuthenticate(['identityCheck'])), true);
  } else {
    assert('15 及以下不认 identityCheck', thrown(() => manager.canAuthenticate(['identityCheck'])), 'TypeError');
  }

  if (sdk >= 31) {
    // Android 12 and later have it
    const m = /** @type {Required<BiometricManager>} */ (manager);
    const strings = m.getStrings(['biometricWeak', 'deviceCredential']);
    assert('getStrings 是冻结的', Object.isFrozen(strings), true);
    assert('getStrings 有三个键', Object.keys(strings).sort().join(','), 'buttonLabel,promptMessage,settingName');
    assert('getStrings 的值是字符串或 null',
           [strings.buttonLabel, strings.promptMessage, strings.settingName]
             .every((v) => v === null || typeof v === 'string'), true);
    assert('getStrings 空数组抛 RangeError', thrown(() => m.getStrings([])), 'RangeError');
  } else {
    assert('11 上没有 getStrings', 'getStrings' in manager, false);
  }

  if (sdk >= 35) {
    // Android 15 and later have it
    const m = /** @type {Required<BiometricManager>} */ (manager);
    const last = m.getLastAuthenticationTime(['biometricStrong']);
    assert('getLastAuthenticationTime 是数或 null', last === null || typeof last === 'number', true);
    if (typeof last === 'number') assert('上一次验证在现在之前', last <= performance.now(), true);
    assert('getLastAuthenticationTime 认 deviceCredential',
           thrown(() => m.getLastAuthenticationTime(['deviceCredential'])), '没抛');
    assert('getLastAuthenticationTime 不收 biometricWeak',
           thrown(() => m.getLastAuthenticationTime(/** @type {any} */ (['biometricWeak']))), 'TypeError');
  } else {
    assert('14 及以下没有 getLastAuthenticationTime', 'getLastAuthenticationTime' in manager, false);
  }

  // ===== new BiometricPrompt =====
  const prompt = new BiometricPrompt({ title: '验收', negativeButtonText: '取消验证' });
  assert('title 读回', prompt.title, '验收');
  assert('subtitle 默认 null', prompt.subtitle, null);
  assert('description 默认 null', prompt.description, null);
  assert('negativeButtonText 读回', prompt.negativeButtonText, '取消验证');
  assert('allowedAuthenticators 默认 [biometricWeak]', JSON.stringify(prompt.allowedAuthenticators), '["biometricWeak"]');
  assert('allowedAuthenticators 是冻结的', Object.isFrozen(prompt.allowedAuthenticators), true);
  assert('isConfirmationRequired 默认 true', prompt.isConfirmationRequired, true);
  assert('成员只读：写了抛 TypeError', thrown(() => { /** @type {any} */ (prompt).title = '别的'; }), 'TypeError');
  // Java's logo setters need SET_BIOMETRIC_DIALOG_ADVANCED, which only system apps can hold
  assert('没有 logo', 'logo' in prompt, false);

  const full = new BiometricPrompt({
    title: '标题',
    subtitle: /** @type {any} */ (5),
    description: '说明',
    allowedAuthenticators: ['biometricStrong', 'deviceCredential'],
    isConfirmationRequired: false,
  });
  assert('subtitle 按字符串转', full.subtitle, '5');
  assert('description 读回', full.description, '说明');
  assert('带 deviceCredential 时 negativeButtonText 是 null', full.negativeButtonText, null);
  assert('allowedAuthenticators 读回',
         JSON.stringify(full.allowedAuthenticators), '["biometricStrong","deviceCredential"]');
  assert('isConfirmationRequired 读回', full.isConfirmationRequired, false);
  assert('subtitle 给 null 是 null', new BiometricPrompt({ title: 't', negativeButtonText: 'n', subtitle: null }).subtitle, null);

  assert('不带参数抛 TypeError', thrown(() => new /** @type {any} */ (BiometricPrompt)()), 'TypeError');
  assert('没有 title 抛 TypeError',
         thrown(() => new BiometricPrompt(/** @type {any} */ ({ negativeButtonText: 'n' }))), 'TypeError');
  assert('title 是空串抛 TypeError', thrown(() => new BiometricPrompt({ title: '', negativeButtonText: 'n' })), 'TypeError');
  assert('不带 deviceCredential 又没有 negativeButtonText 抛 TypeError',
         thrown(() => new BiometricPrompt({ title: 't' })), 'TypeError');
  assert('带 deviceCredential 又给了 negativeButtonText 抛 TypeError',
         thrown(() => new BiometricPrompt({ title: 't', negativeButtonText: 'n', allowedAuthenticators: ['deviceCredential'] })),
         'TypeError');
  assert('allowedAuthenticators 空数组抛 RangeError',
         thrown(() => new BiometricPrompt({ title: 't', negativeButtonText: 'n', allowedAuthenticators: [] })), 'RangeError');
  assert('allowedAuthenticators 名字写错抛 TypeError',
         thrown(() => new BiometricPrompt({ title: 't', negativeButtonText: 'n', allowedAuthenticators: /** @type {any} */ (['iris']) })),
         'TypeError');

  // ===== BiometricHelpEvent =====
  const help = new BiometricHelpEvent('authenticationhelp', { helpCode: 'acquiredTooFast', helpString: '慢一点' });
  assert('BiometricHelpEvent 的 helpCode', help.helpCode, 'acquiredTooFast');
  assert('BiometricHelpEvent 的 helpString', help.helpString, '慢一点');
  assert('BiometricHelpEvent 是 Event', help instanceof Event, true);
  assert('BiometricHelpEvent 不给 helpCode 抛 TypeError',
         thrown(() => new BiometricHelpEvent('authenticationhelp', /** @type {any} */ ({}))), 'TypeError');
  assert('BiometricHelpEvent 的 helpCode 写错抛 TypeError',
         thrown(() => new BiometricHelpEvent('authenticationhelp', /** @type {any} */ ({ helpCode: 'wet' }))), 'TypeError');

  // ===== authenticate: checked on the spot =====
  assert('authenticate 的页面不对抛 TypeError',
         thrown(() => prompt.authenticate(/** @type {any} */ ({}))), 'TypeError');
  assert('元音开头的类名前面是 an',
         thrownMessage(() => prompt.authenticate(/** @type {any} */ ({}))),
         "Failed to execute 'authenticate' on 'BiometricPrompt': expected an Activity, got Object");
  assert('authenticate 不带参数抛 TypeError',
         thrown(() => /** @type {any} */ (prompt).authenticate()), 'TypeError');
  const aborted = new AbortController();
  aborted.abort();
  const early = await settle(prompt.authenticate(activity, { signal: aborted.signal }), 3000);
  assert('signal 已经中止：拒绝成 signal.reason', early.error === aborted.signal.reason, true);

  // ===== authenticate: the system's dialog =====
  if (weak !== 'success') {
    const r = await settle(prompt.authenticate(activity), 10000);
    assert('这台手机不能用生物识别：拒绝成 NotSupportedError',
           rejection(r).startsWith('NotSupportedError BiometricPromptError'), true);
    console.log('  （这台手机不能用生物识别：' + weak + '，弹框的几条跳过）');
    return;
  }

  // The negative button
  const first = prompt.authenticate(activity);
  assert('弹框还在时再调抛 InvalidStateError', thrown(() => prompt.authenticate(activity)), 'InvalidStateError');
  await sleep(1500);
  request('tap 取消验证');
  const byButton = await settle(first, 10000);
  assert('点否定按钮：NotAllowedError，cause.code 是 negativeButton',
         rejection(byButton), 'NotAllowedError BiometricPromptError negativeButton');
  const cause = byButton.error instanceof Error ? /** @type {{ cause?: unknown }} */ (byButton.error).cause : null;
  assert('cause 的 message 是字符串', cause instanceof Error && typeof cause.message === 'string', true);

  // The back key
  await sleep(500);
  const second = prompt.authenticate(activity);
  await sleep(1500);
  request('key back');
  assert('按返回键：NotAllowedError，cause.code 是 userCanceled',
         rejection(await settle(second, 10000)), 'NotAllowedError BiometricPromptError userCanceled');

  // The signal
  await sleep(500);
  const controller = new AbortController();
  const third = prompt.authenticate(activity, { signal: controller.signal });
  await sleep(1500);
  controller.abort();
  const byAbort = await settle(third, 10000);
  assert('中止：拒绝成 signal.reason', byAbort.error === controller.signal.reason, true);
  await sleep(1000);
}
