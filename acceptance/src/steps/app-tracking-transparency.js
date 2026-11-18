// Tracking authorization and the advertising identifier: ATTrackingManager, ASIdentifierManager.
//
// These two classes are not in the core; they come from the capability package
// @nacrejs/app-tracking-transparency (present only when installed).
//
// The automated part **must not bring up the system authorization prompt**: once the prompt is up,
// every later step is covered by it. So only what does not prompt is checked automatically: reading
// the authorization status, the shape of the advertising identifier, that they cannot be created
// with new, what wrong usage throws. Requesting authorization is on a button in the panel, for a
// person to tap.

import { panelRow, systemPanel } from './pasteboard.js';

const STATUSES = ['notDetermined', 'restricted', 'denied', 'authorized'];
const ZERO_IDENTIFIER = '00000000-0000-0000-0000-000000000000';
const UUID = /^[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/;

/** @param {import("../main.js").StepContext} ctx */
export function stepAppTrackingTransparency(ctx) {
  const { assert } = ctx;
  console.log('--- 跟踪授权和广告标识（@nacrejs/app-tracking-transparency）---');

  // ===== Project configuration =====
  //
  // In its manifest this package requires the project to provide NSUserTrackingUsageDescription.
  // Without it, the system terminates the App the moment authorization is requested. The acceptance
  // tests' nacre.config.json provides it; this checks that it really made it into Info.plist
  const usage = application.info.NSUserTrackingUsageDescription;
  assert('Info.plist 里有 NSUserTrackingUsageDescription',
         typeof usage === 'string' && usage.length > 0, true);

  // ===== ATTrackingManager =====
  assert('ATTrackingManager 是全局的类', typeof ATTrackingManager, 'function');
  assert('它继承 NSObject',
         Object.getPrototypeOf(ATTrackingManager) === NSObject, true);
  try {
    // @ts-expect-error the constructor is private
    new ATTrackingManager();
    console.log('  ✗ ATTrackingManager 居然能 new');
  } catch (err) {
    assert('ATTrackingManager 不能 new', err instanceof TypeError, true);
    assert('报错说它不能用 new 创建', String(err.message).includes('Illegal constructor'), true);
  }
  try {
    // @ts-expect-error the constructor is private, it cannot be subclassed
    class MyTracking extends ATTrackingManager {}
    // @ts-expect-error likewise
    new MyTracking();
    console.log('  ✗ ATTrackingManager 居然能继承');
  } catch (err) {
    assert('ATTrackingManager 不能继承', err instanceof TypeError, true);
  }

  // ---- trackingAuthorizationStatus: a read-only property on the class ----
  const status = ATTrackingManager.trackingAuthorizationStatus;
  assert('trackingAuthorizationStatus 是字符串', typeof status, 'string');
  assert('它是四个状态之一', STATUSES.includes(status), true);
  assert('连读两次一样', ATTrackingManager.trackingAuthorizationStatus, status);
  const statusDescriptor =
    Object.getOwnPropertyDescriptor(ATTrackingManager, 'trackingAuthorizationStatus');
  assert('它是类上的取值器，没有 setter',
         statusDescriptor !== undefined && typeof statusDescriptor.get === 'function' &&
         statusDescriptor.set === undefined, true);
  try {
    // @ts-expect-error read-only
    ATTrackingManager.trackingAuthorizationStatus = 'authorized';
    console.log('  ✗ trackingAuthorizationStatus 居然能写');
  } catch (err) {
    assert('trackingAuthorizationStatus 只读，写了抛 TypeError', err instanceof TypeError, true);
  }
  assert('写过之后状态没变', ATTrackingManager.trackingAuthorizationStatus, status);
  assert('实例上没有这个属性（它是类的）',
         'trackingAuthorizationStatus' in ATTrackingManager.prototype, false);

  // ---- requestTrackingAuthorization: exists, but is not called here (it would prompt) ----
  assert('requestTrackingAuthorization 是类上的方法',
         typeof ATTrackingManager.requestTrackingAuthorization, 'function');
  assert('它不收参数', ATTrackingManager.requestTrackingAuthorization.length, 0);
  // The request method with an expanded interface added in iOS 27.2 is not bound
  assert('明确不支持：requestTrackingAuthorizationPreferringExpandedInterface 不存在',
         'requestTrackingAuthorizationPreferringExpandedInterface' in ATTrackingManager, false);

  // ===== ASIdentifierManager =====
  assert('ASIdentifierManager 是全局的类', typeof ASIdentifierManager, 'function');
  try {
    // @ts-expect-error the constructor is private
    new ASIdentifierManager();
    console.log('  ✗ ASIdentifierManager 居然能 new');
  } catch (err) {
    assert('ASIdentifierManager 不能 new', err instanceof TypeError, true);
    assert('报错说它不能用 new 创建', String(err.message).includes('Illegal constructor'), true);
  }

  // ---- sharedManager(): a class method in the headers, hence the parentheses ----
  const manager = ASIdentifierManager.sharedManager();
  assert('sharedManager() 给的是 ASIdentifierManager',
         manager instanceof ASIdentifierManager, true);
  assert('它也是 NSObject', manager instanceof NSObject, true);
  // The system's +sharedManager returns a new object on every call (measured with a probe); "the
  // same one" is maintained by the runtime on the JS side
  assert('每次调得到同一个对象', ASIdentifierManager.sharedManager() === manager, true);
  const take = ASIdentifierManager.sharedManager;
  assert('把方法摘下来单独调，也是同一个对象', take() === manager, true);

  // ---- advertisingIdentifier ----
  const identifier = manager.advertisingIdentifier;
  assert('advertisingIdentifier 是字符串', typeof identifier, 'string');
  assert('形如大写的 UUID', UUID.test(identifier), true);
  assert('连读两次一样', manager.advertisingIdentifier, identifier);
  // Without authorization the system gives the all-zero value; it is passed on as is, not turned
  // into null
  if (status !== 'authorized') {
    assert('没授权（' + status + '）时是全零的标识', identifier, ZERO_IDENTIFIER);
  } else {
    console.log('  ! 已经授权过了，「没授权时是全零」这一条这次没验');
  }
  try {
    // @ts-expect-error read-only
    manager.advertisingIdentifier = ZERO_IDENTIFIER;
    console.log('  ✗ advertisingIdentifier 居然能写');
  } catch (err) {
    assert('advertisingIdentifier 只读，写了抛 TypeError', err instanceof TypeError, true);
  }
  try {
    // An object created bypassing the constructor: the right prototype, but no native object
    const fake = Object.create(ASIdentifierManager.prototype);
    void fake.advertisingIdentifier;
    console.log('  ✗ 没有原生对象的空壳居然读得出 advertisingIdentifier');
  } catch (err) {
    assert('空壳上读 advertisingIdentifier 抛 TypeError', err instanceof TypeError, true);
  }
  // The switch deprecated since iOS 14 is not bound; its replacement is trackingAuthorizationStatus
  assert('明确不支持：isAdvertisingTrackingEnabled 不存在',
         'isAdvertisingTrackingEnabled' in manager, false);
  assert('明确不支持：advertisingTrackingEnabled 不存在',
         'advertisingTrackingEnabled' in manager, false);

  console.log('  实测：trackingAuthorizationStatus = ' + status +
              '，advertisingIdentifier = ' + identifier);

  // ===== Requesting authorization =====
  //
  // When the status is already decided (not notDetermined), the system no longer prompts and hands
  // back the current status directly; this case can be checked automatically. When it is not
  // decided yet, a call prompts right away, so that is left to the button
  /** @param {string} how */
  const request = (how) => {
    const promise = ATTrackingManager.requestTrackingAuthorization();
    assert(how + '：requestTrackingAuthorization() 返回 Promise',
           promise instanceof Promise, true);
    return promise.then((answer) => {
      assert(how + '：兑现成四个状态之一', STATUSES.includes(answer), true);
      assert(how + '：和这时读到的 trackingAuthorizationStatus 一致',
             ATTrackingManager.trackingAuthorizationStatus, answer);
      const now = ASIdentifierManager.sharedManager().advertisingIdentifier;
      if (answer !== 'authorized') {
        assert(how + '：没授权，广告标识是全零', now, ZERO_IDENTIFIER);
      }
      console.log('  实测（' + how + '）：授权状态 = ' + answer + '，advertisingIdentifier = ' + now);
      return answer;
    }, (err) => {
      console.log('  ✗ ' + how + '：requestTrackingAuthorization() 被拒了: ' +
                  (err instanceof Error ? err.message : String(err)));
      return undefined;
    });
  };

  panelRow(systemPanel(ctx), [
    ['申请跟踪授权', () => {
      const before = ATTrackingManager.trackingAuthorizationStatus;
      console.log('  ✓ 真实触摸：申请跟踪授权，申请前的状态 = ' + before +
                  (before === 'notDetermined' ? '（系统会弹出提示框）' : '（已经定了，不会再弹框）'));
      request('真实触摸');
    }],
    ['读广告标识', () => {
      console.log('  ✓ 真实触摸：trackingAuthorizationStatus = ' +
                  ATTrackingManager.trackingAuthorizationStatus + '，advertisingIdentifier = ' +
                  ASIdentifierManager.sharedManager().advertisingIdentifier);
    }],
  ]);
  console.log('  ✓ 面板里多了一排按钮：申请跟踪授权 / 读广告标识');

  if (status === 'notDetermined') {
    console.log('  ! 授权状态还没定，自动申请会弹出系统提示框，所以不跑；' +
                '「Promise 兑现成什么」这一组未验证，请点面板里的「申请跟踪授权」');
    return undefined;
  }
  return request('状态已定，不弹框');
}
