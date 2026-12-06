// LAContext: Face ID / Touch ID authentication. Capability package @nacrejs/local-authentication.
//
// The automated part **shows no system UI**: creating objects, reading and writing properties,
// canEvaluatePolicy, what invalid arguments throw, and two rejections the system guarantees show no
// UI (an invalidated context, interactionNotAllowed). Real authentication is on the panel's buttons
// and only runs when one is tapped.

import { panelRow, systemPanel } from './pasteboard.js';

const LA_DOMAIN = 'com.apple.LocalAuthentication';

// Every possible err.name when authentication fails
const ERROR_NAMES = [
  'AuthenticationFailedError', 'UserCancelError', 'UserFallbackError', 'SystemCancelError',
  'PasscodeNotSetError', 'BiometryNotAvailableError', 'BiometryNotEnrolledError',
  'BiometryLockoutError', 'AppCancelError', 'InvalidContextError', 'NotInteractiveError',
  'NSError',
];

/**
 * Expects fn to throw a TypeError synchronously, with every piece of fragments in the error
 * message.
 *
 * @param {(label: string, actual: unknown, expected: unknown) => void} assert
 * @param {string} label
 * @param {() => unknown} fn
 * @param {string[]} [fragments]
 */
function throwsTypeError(assert, label, fn, fragments = []) {
  try {
    fn();
    assert(label, '没有抛', '抛 TypeError');
  } catch (err) {
    const message = String(err && err.message);
    const missing = fragments.filter((f) => !message.includes(f));
    assert(label, err instanceof TypeError && missing.length === 0 ? 'TypeError'
           : (err && err.name) + ': ' + message, 'TypeError');
  }
}

/** @param {any} err */
function describeFailure(err) {
  return err.name + '（code ' + err.code + '，' + err.domain + '）：' + err.message;
}

/**
 * @param {import("../main.js").StepContext} ctx
 * @returns {Promise<void>}
 */
export function stepLocalAuthentication(ctx) {
  const { assert } = ctx;
  console.log('--- LAContext（@nacrejs/local-authentication）---');

  // ---- Present only when installed; can be new'd ----
  assert('LAContext 是全局的类', typeof LAContext, 'function');
  const context = new LAContext();
  assert('new 出来的是 LAContext', context instanceof LAContext, true);
  assert('它也是 NSObject', context instanceof NSObject, true);
  assert('每次 new 是新的对象', new LAContext() !== context, true);
  {
    class Mine extends LAContext {}
    const mine = new Mine();
    assert('能继承：子类 new 出来是 LAContext', mine instanceof LAContext && mine instanceof Mine, true);
  }

  // ---- biometryType: a read-only string enum ----
  const kinds = ['none', 'touchID', 'faceID', 'opticID'];
  assert('biometryType 是四个名字之一', kinds.includes(context.biometryType), true);
  console.log('  实测：biometryType = ' + context.biometryType);
  throwsTypeError(assert, 'biometryType 只读', () => {
    // @ts-expect-error read-only
    context.biometryType = 'faceID';
  });

  // ---- canEvaluatePolicy: synchronous, boolean, no UI ----
  const before = performance.now();
  const canBiometrics = context.canEvaluatePolicy('deviceOwnerAuthenticationWithBiometrics');
  const cost = performance.now() - before;
  const canOwner = context.canEvaluatePolicy('deviceOwnerAuthentication');
  assert('canEvaluatePolicy(生物认证) 是布尔', typeof canBiometrics, 'boolean');
  assert('canEvaluatePolicy(生物认证或密码) 是布尔', typeof canOwner, 'boolean');
  console.log('  实测：能用生物认证 = ' + canBiometrics + '，能用生物认证或密码 = ' + canOwner +
              '，问一次用了 ' + cost.toFixed(1) + ' ms');
  assert('问过之后 biometryType 仍是四个名字之一', kinds.includes(context.biometryType), true);
  // If biometrics can be used, the device must have some kind of biometrics
  assert('能用生物认证时 biometryType 不是 none',
         !canBiometrics || context.biometryType !== 'none', true);

  const choices = ['expected one of', 'deviceOwnerAuthenticationWithBiometrics',
                   'deviceOwnerAuthentication'];
  throwsTypeError(assert, 'canEvaluatePolicy：不认识的策略抛，并列出可选值', () => {
    // @ts-expect-error no such policy
    context.canEvaluatePolicy('biometrics');
  }, choices);
  throwsTypeError(assert, 'canEvaluatePolicy：不带策略抛', () => {
    // @ts-expect-error missing argument
    context.canEvaluatePolicy();
  }, choices);
  throwsTypeError(assert, 'canEvaluatePolicy：策略给数字抛', () => {
    // @ts-expect-error the policy is a string
    context.canEvaluatePolicy(1);
  }, choices);
  // Deliberately not supported: the two companion-device (watch) policies
  throwsTypeError(assert, 'canEvaluatePolicy：配套设备的策略不支持', () => {
    // @ts-expect-error not supported
    context.canEvaluatePolicy('deviceOwnerAuthenticationWithCompanion');
  }, choices);

  // ---- canEvaluatePolicyError: why authentication isn't possible. Synchronous, no UI, doesn't
  // throw ----
  // Natively it's the out-parameter of canEvaluatePolicy:error:. null when authentication is
  // possible; otherwise an error object (returned, not thrown), shaped like the one
  // evaluatePolicy() rejects with
  // The four reasons authentication "can't start" (the ones the header marks with could not start)
  const CANNOT_START = ['PasscodeNotSetError', 'BiometryNotAvailableError',
                        'BiometryNotEnrolledError', 'BiometryLockoutError'];
  /** @type {Array<['deviceOwnerAuthenticationWithBiometrics' | 'deviceOwnerAuthentication', boolean]>} */
  const asked = [['deviceOwnerAuthenticationWithBiometrics', canBiometrics],
                 ['deviceOwnerAuthentication', canOwner]];
  for (const [policy, can] of asked) {
    let why;
    let thrown = '没抛';
    try { why = context.canEvaluatePolicyError(policy); } catch (err) { thrown = String(err); }
    assert('canEvaluatePolicyError(' + policy + ') 不抛', thrown, '没抛');
    if (thrown !== '没抛' || why === undefined) continue;
    console.log('  实测：canEvaluatePolicyError(' + policy + ') = ' +
                (why === null ? 'null' : describeFailure(why)));
    assert('canEvaluatePolicyError(' + policy + ')：能认证时是 null，不能时不是',
           why === null, can);
    if (why === null) continue;
    assert(policy + ' 的原因：是 NSError', why instanceof NSError, true);
    assert(policy + ' 的原因：name 是约定的十二个之一', ERROR_NAMES.includes(why.name), true);
    assert(policy + ' 的原因：name 是「开始不了」的四种之一', CANNOT_START.includes(why.name), true);
    assert(policy + ' 的原因：code 是数', typeof why.code, 'number');
    assert(policy + ' 的原因：domain', why.domain, LA_DOMAIN);
    assert(policy + ' 的原因：message 是非空字符串',
           typeof why.message === 'string' && why.message.length > 0, true);
    const again = context.canEvaluatePolicyError(policy);
    assert(policy + ' 的原因：每次问得到一个新的对象', again !== null && again !== why, true);
    assert(policy + ' 的原因：两次问到的是同一种', again !== null && again.name, why.name);
  }
  throwsTypeError(assert, 'canEvaluatePolicyError：不认识的策略抛，并列出可选值', () => {
    // @ts-expect-error no such policy
    context.canEvaluatePolicyError('biometrics');
  }, ['canEvaluatePolicyError', ...choices]);
  throwsTypeError(assert, 'canEvaluatePolicyError：不带策略抛', () => {
    // @ts-expect-error missing argument
    context.canEvaluatePolicyError();
  }, choices);
  throwsTypeError(assert, 'canEvaluatePolicyError：策略给数字抛', () => {
    // @ts-expect-error the policy is a string
    context.canEvaluatePolicyError(1);
  }, choices);
  throwsTypeError(assert, 'canEvaluatePolicyError：配套设备的策略不支持', () => {
    // @ts-expect-error not supported
    context.canEvaluatePolicyError('deviceOwnerAuthenticationWithCompanion');
  }, choices);

  // ---- Properties: defaults ----
  assert('localizedFallbackTitle 默认 null', context.localizedFallbackTitle, null);
  assert('localizedCancelTitle 默认 null', context.localizedCancelTitle, null);
  assert('touchIDAuthenticationAllowableReuseDuration 默认 0',
         context.touchIDAuthenticationAllowableReuseDuration, 0);
  assert('interactionNotAllowed 默认 false', context.interactionNotAllowed, false);

  // ---- Properties: reads, writes and conversion ----
  context.localizedFallbackTitle = 'Use PIN';
  assert('localizedFallbackTitle 写进去读出来', context.localizedFallbackTitle, 'Use PIN');
  context.localizedFallbackTitle = '';
  assert('localizedFallbackTitle 写空串读回空串（隐藏那个按钮）',
         context.localizedFallbackTitle === '', true);
  // @ts-expect-error the type wants a string or null; the runtime converts with String()
  context.localizedFallbackTitle = 5;
  assert('localizedFallbackTitle 写数字：转成字符串', context.localizedFallbackTitle, '5');
  context.localizedFallbackTitle = null;
  assert('localizedFallbackTitle 写 null 读回 null', context.localizedFallbackTitle, null);
  context.localizedFallbackTitle = 'x';
  // @ts-expect-error the type wants a string or null; at runtime undefined counts as null
  context.localizedFallbackTitle = undefined;
  assert('localizedFallbackTitle 写 undefined 读回 null', context.localizedFallbackTitle, null);

  context.localizedCancelTitle = 'Not now';
  assert('localizedCancelTitle 写进去读出来', context.localizedCancelTitle, 'Not now');
  context.localizedCancelTitle = null;
  assert('localizedCancelTitle 写 null 读回 null', context.localizedCancelTitle, null);

  context.touchIDAuthenticationAllowableReuseDuration = 60;
  assert('touchIDAuthenticationAllowableReuseDuration 写 60 读回 60',
         context.touchIDAuthenticationAllowableReuseDuration, 60);
  // @ts-expect-error the type definition requires a number; at runtime it's converted with Number()
  context.touchIDAuthenticationAllowableReuseDuration = '30';
  assert('写字符串 "30"：转成数', context.touchIDAuthenticationAllowableReuseDuration, 30);
  throwsTypeError(assert, '写转不出数的值抛', () => {
    // @ts-expect-error requires a number
    context.touchIDAuthenticationAllowableReuseDuration = 'soon';
  }, ['finite number']);
  throwsTypeError(assert, '写 undefined 抛', () => {
    // @ts-expect-error requires a number
    context.touchIDAuthenticationAllowableReuseDuration = undefined;
  }, ['finite number']);
  throwsTypeError(assert, '写 NaN 抛', () => {
    context.touchIDAuthenticationAllowableReuseDuration = NaN;
  }, ['finite number']);
  throwsTypeError(assert, '写负数抛（取值范围由这个属性自己拒）', () => {
    context.touchIDAuthenticationAllowableReuseDuration = -1;
  }, ['must not be negative']);
  assert('被拒之后原值不动', context.touchIDAuthenticationAllowableReuseDuration, 30);
  context.touchIDAuthenticationAllowableReuseDuration = 0;

  context.interactionNotAllowed = true;
  assert('interactionNotAllowed 写 true 读回 true', context.interactionNotAllowed, true);
  // @ts-expect-error the type wants a boolean; at runtime it's converted by truthiness
  context.interactionNotAllowed = 0;
  assert('interactionNotAllowed 写 0：转成 false', context.interactionNotAllowed, false);
  // @ts-expect-error same as above. 'false' is a non-empty string, so it's truthy
  context.interactionNotAllowed = 'false';
  assert("interactionNotAllowed 写 'false'：是 true（和 Web 一致）",
         context.interactionNotAllowed, true);
  context.interactionNotAllowed = false;

  // ---- Members deliberately not supported: absent, not placeholders that throw when read ----
  for (const name of ['localizedReason', 'evaluateAccessControl', 'setCredential',
                      'isCredentialSet', 'domainState', 'evaluatedPolicyDomainState',
                      'maxBiometryFailures']) {
    assert('没有 ' + name + ' 这个成员', name in context, false);
  }

  // ---- evaluatePolicy: invalid arguments always throw synchronously rather than rejecting; none
  // of these reach the system ----
  const reason = { localizedReason: 'Acceptance run' };
  throwsTypeError(assert, 'evaluatePolicy：不认识的策略同步抛，并列出可选值', () => {
    // @ts-expect-error no such policy
    context.evaluatePolicy('faceID', reason);
  }, choices);
  throwsTypeError(assert, 'evaluatePolicy：不带策略同步抛', () => {
    // @ts-expect-error missing argument
    context.evaluatePolicy();
  });
  throwsTypeError(assert, 'evaluatePolicy：不带 options 同步抛', () => {
    // @ts-expect-error missing options
    context.evaluatePolicy('deviceOwnerAuthentication');
  }, ['localizedReason']);
  throwsTypeError(assert, 'evaluatePolicy：options 给 null 同步抛', () => {
    // @ts-expect-error options is required
    context.evaluatePolicy('deviceOwnerAuthentication', null);
  }, ['localizedReason']);
  throwsTypeError(assert, 'evaluatePolicy：options 里没有 localizedReason 同步抛', () => {
    // @ts-expect-error localizedReason is required
    context.evaluatePolicy('deviceOwnerAuthentication', {});
  }, ['localizedReason']);
  throwsTypeError(assert, 'evaluatePolicy：localizedReason 是 undefined 视为没带', () => {
    // @ts-expect-error localizedReason is required
    context.evaluatePolicy('deviceOwnerAuthentication', { localizedReason: undefined });
  }, ['localizedReason']);
  throwsTypeError(assert, 'evaluatePolicy：localizedReason 是空串同步抛', () => {
    context.evaluatePolicy('deviceOwnerAuthentication', { localizedReason: '' });
  }, ['localizedReason', 'empty']);
  throwsTypeError(assert, 'evaluatePolicy：localizedReason 是 null 同步抛（转成空串）', () => {
    // @ts-expect-error requires a string
    context.evaluatePolicy('deviceOwnerAuthentication', { localizedReason: null });
  }, ['localizedReason', 'empty']);

  // ---- invalidate ----
  const dead = new LAContext();
  assert('invalidate() 没有返回值', dead.invalidate(), undefined);
  let twice = 'ok';
  try { dead.invalidate(); } catch (err) { twice = String(err); }
  assert('作废两次不抛', twice, 'ok');
  // The expectations come from the header (LAErrorInvalidContext) and a probe on macOS; this is the
  // first time it runs on iOS
  assert('作废之后 canEvaluatePolicy 是 false',
         dead.canEvaluatePolicy('deviceOwnerAuthentication'), false);
  let deadWhy = '没问到';
  try {
    const why = dead.canEvaluatePolicyError('deviceOwnerAuthentication');
    deadWhy = why === null ? 'null' : why.name;
  } catch (err) { deadWhy = '抛了 ' + String(err); }
  assert('作废之后 canEvaluatePolicyError 的原因是 InvalidContextError', deadWhy, 'InvalidContextError');
  assert('作废之后 biometryType 还读得到', kinds.includes(dead.biometryType), true);

  // ---- Two rejections that show no UI ----
  /**
   * @param {string} label
   * @param {Promise<unknown>} pending
   * @param {string[]} names the allowed err.name values
   */
  const expectRejection = (label, pending, names) => {
    assert(label + '：返回的是 Promise', pending instanceof Promise, true);
    let settled = false;
    const outcome = pending.then((value) => {
      settled = true;
      assert(label + '：被拒绝', '兑现成了 ' + value, '被拒绝');
    }, (err) => {
      settled = true;
      console.log('  实测：' + label + ' → ' + describeFailure(err));
      assert(label + '：被拒绝，err.name 在约定的名字里', names.includes(err.name), true);
      assert(label + '：拒绝的是 NSError', err instanceof NSError, true);
      assert(label + '：err.name 是约定的十二个之一', ERROR_NAMES.includes(err.name), true);
      assert(label + '：err.code 是数', typeof err.code, 'number');
      assert(label + '：err.domain', err.domain, LA_DOMAIN);
      assert(label + '：err.message 是非空字符串',
             typeof err.message === 'string' && err.message.length > 0, true);
    });
    const deadline = new Promise((resolve) => {
      setTimeout(() => {
        if (!settled) console.log('  ! ' + label + '：5 秒内没有结算，这一组未验证');
        resolve(undefined);
      }, 5000);
    });
    return Promise.race([outcome, deadline]);
  };

  // An invalidated context: the system gives LAErrorInvalidContext directly, with no UI
  const first = expectRejection('作废之后 evaluatePolicy',
                                dead.evaluatePolicy('deviceOwnerAuthentication', reason),
                                ['InvalidContextError']).then(() => {
    return undefined;
  });

  // interactionNotAllowed: the system promises "when UI would be needed, fail with
  // LAErrorNotInteractive instead".
  // Only run on the simulator: whether the first Face ID use on a real device shows a permission
  // prompt first hasn't been verified
  let second = Promise.resolve(undefined);
  if (application.info.DTPlatformName === 'iphonesimulator') {
    const quiet = new LAContext();
    quiet.interactionNotAllowed = true;
    second = first.then(() => expectRejection(
      'interactionNotAllowed 时 evaluatePolicy',
      quiet.evaluatePolicy('deviceOwnerAuthentication', reason),
      // A simulator without a passcode fails before "UI would be needed"; both count as correct
      ['NotInteractiveError', 'PasscodeNotSetError']));
  } else {
    console.log('  ! 不在模拟器上，interactionNotAllowed 那一条不自动跑（没验证过真机上会不会先出权限提示框）');
  }

  // ---- On screen: a row of buttons; tapping one really authenticates ----
  /**
   * @param {string} label
   * @param {LAPolicy} policy
   * @param {(c: LAContext) => void} [prepare]
   */
  const authenticate = (label, policy, prepare) => () => {
    const c = new LAContext();
    if (prepare) prepare(c);
    console.log('  真实触摸：' + label + '，biometryType = ' + c.biometryType +
                '，canEvaluatePolicy = ' + c.canEvaluatePolicy(policy));
    c.evaluatePolicy(policy, { localizedReason: 'Confirm it is you (acceptance)' }).then(
      (value) => { console.log('  ✓ 真实触摸：' + label + ' 通过，兑现的值 = ' + value); },
      (err) => { console.log('  ✓ 真实触摸：' + label + ' 没通过 → ' + describeFailure(err)); });
    return c;
  };
  panelRow(systemPanel(ctx), [
    ['面容/指纹', authenticate('生物认证', 'deviceOwnerAuthenticationWithBiometrics', (c) => {
      c.localizedFallbackTitle = 'Use PIN';
      c.localizedCancelTitle = 'Not now';
    })],
    ['或密码', authenticate('生物认证或密码', 'deviceOwnerAuthentication')],
    ['认证中作废', () => {
      const c = authenticate('认证中作废', 'deviceOwnerAuthentication')();
      // Invalidate it after the UI appears: it should end with AppCancelError
      setTimeout(() => { c.invalidate(); }, 1500);
    }],
  ]);
  console.log('  ✓ 面板里多了一排按钮：面容/指纹、或密码、认证中作废');

  return second.then(() => {
    console.log('--- LAContext：以上异步断言跑完 ---');
  });
}
