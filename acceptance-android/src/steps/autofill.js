// Autofill: what a password manager needs to recognize a form. View's autofillHints and
// importantForAutofill (state), and activity.autofillManager (AutofillManager, one per activity,
// cannot be constructed).
//
// - autofillHints is a list of non-empty strings, read back as a frozen copy; [] means no hints.
//   Not a list (a string, null) throws TypeError, and so does an empty string in it.
// - importantForAutofill is an enum: a misspelled name logs a warning and leaves the value as it was.
// - autofillManager: isEnabled, hasEnabledAutofillServices and isAutofillSupported are read-only;
//   commit(), cancel() and requestAutofill(view) are actions, InvalidStateError once the activity is
//   destroyed; requestAutofill also throws InvalidStateError for a view not attached to this activity.
//
// Two parts: stepAutofill runs while the first activity is alive and keeps its manager;
// stepAutofillAfterClose runs after that activity was destroyed (by the permissions step) and checks
// the actions on the kept manager. Whether a real fill fires the text field's input event needs an
// autofill service with saved data, which the run does not have.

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
 * Runs fn and collects the warnings logged meanwhile (the first argument of console.warn), joined
 * with ' | '; an empty string if there were none
 * @param {() => unknown} fn
 */
function warnings(fn) {
  const original = console.warn;
  /** @type {string[]} */
  const seen = [];
  console.warn = (/** @type {unknown} */ first) => { seen.push(String(first)); };
  try {
    fn();
  } finally {
    console.warn = original;
  }
  return seen.join(' | ');
}

/** The first activity's manager, kept for the second part */
/** @type {AutofillManager | null} */
let kept = null;

/**
 * @param {import("../main.js").StepContext} ctx
 */
export async function stepAutofill(ctx) {
  const { assert, activity } = ctx;
  console.log('--- 自动填充 ---');
  /** @type {any} */
  let bad;

  // ---- autofillHints ----
  const user = new EditText();
  assert('autofillHints 默认是空数组', Array.isArray(user.autofillHints) && user.autofillHints.length === 0, true);
  assert('autofillHints 读出来是冻结的', Object.isFrozen(user.autofillHints), true);
  const hints = ['username', 'myCustomHint'];
  user.autofillHints = hints;
  assert('autofillHints 写什么读回什么（自定义的也收）', user.autofillHints.join(','), 'username,myCustomHint');
  assert('读回的是副本', user.autofillHints !== hints, true);
  assert('读回的副本是冻结的', Object.isFrozen(user.autofillHints), true);
  hints.push('password');
  assert('写进去之后改原来的数组不影响', user.autofillHints.length, 2);
  assert('写自定义的提示不打警告', warnings(() => { user.autofillHints = ['loyaltyCardNumber']; }), '');
  bad = [5];
  user.autofillHints = bad;
  assert('元素照 Web IDL 转成字符串', user.autofillHints[0], '5');
  user.autofillHints = ['username'];
  bad = 'username';
  assert('写字符串抛 TypeError', thrown(() => { user.autofillHints = bad; }), 'TypeError');
  bad = null;
  assert('写 null 抛 TypeError', thrown(() => { user.autofillHints = bad; }), 'TypeError');
  assert('有空字符串抛 TypeError', thrown(() => { user.autofillHints = ['username', '']; }), 'TypeError');
  assert('抛了之后值不变', user.autofillHints.join(','), 'username');
  user.autofillHints = [];
  assert('写回空数组就是没有提示', user.autofillHints.length, 0);

  // ---- importantForAutofill ----
  assert("importantForAutofill 默认是 'auto'", user.importantForAutofill, 'auto');
  user.importantForAutofill = 'noExcludeDescendants';
  assert('importantForAutofill 写什么读回什么', user.importantForAutofill, 'noExcludeDescendants');
  bad = 'never';
  const warned = warnings(() => { user.importantForAutofill = bad; });
  assert('importantForAutofill 写错打一条警告', warned.includes('importantForAutofill'), true);
  assert('写错之后值不变', user.importantForAutofill, 'noExcludeDescendants');
  user.importantForAutofill = 'yes';

  // ---- Attached: the native side accepts them ----
  if (activity === undefined) {
    assert('有页面', false, true);
    return;
  }
  const password = new EditText();
  password.autofillHints = ['password'];
  user.autofillHints = ['username'];
  const form = new LinearLayout();
  form.orientation = 'vertical';
  form.importantForAutofill = 'auto';
  form.addView(user);
  form.addView(password);
  const free = new EditText();
  assert('挂上时原生收下了，没有警告', warnings(() => { activity.contentView = form; }), '');
  assert('挂上之后 autofillHints 还是写进去的', password.autofillHints.join(','), 'password');
  assert('挂上之后 importantForAutofill 还是写进去的', user.importantForAutofill, 'yes');

  // ---- AutofillManager ----
  const manager = activity.autofillManager;
  assert('activity.autofillManager 是 AutofillManager', manager instanceof AutofillManager, true);
  assert('每次读到同一个', activity.autofillManager === manager, true);
  bad = AutofillManager;
  assert('new AutofillManager 抛 TypeError', thrown(() => new bad()), 'TypeError');
  assert('isEnabled 是布尔值', typeof manager.isEnabled, 'boolean');
  assert('hasEnabledAutofillServices 是布尔值', typeof manager.hasEnabledAutofillServices, 'boolean');
  assert('isAutofillSupported 是布尔值', typeof manager.isAutofillSupported, 'boolean');
  console.log('  这台手机上：isEnabled ' + manager.isEnabled + '，hasEnabledAutofillServices ' +
              manager.hasEnabledAutofillServices + '，isAutofillSupported ' + manager.isAutofillSupported);
  assert('requestAutofill 挂着的视图不抛', thrown(() => manager.requestAutofill(user)), '没抛');
  assert('requestAutofill 自由的视图抛 InvalidStateError', thrown(() => manager.requestAutofill(free)), 'InvalidStateError');
  bad = manager;
  assert('requestAutofill 不是视图抛 TypeError', thrown(() => bad.requestAutofill({})), 'TypeError');
  assert('requestAutofill 没给参数抛 TypeError', thrown(() => bad.requestAutofill()), 'TypeError');
  assert('cancel 不抛', thrown(() => manager.cancel()), '没抛');
  assert('commit 不抛', thrown(() => manager.commit()), '没抛');
  activity.contentView = null;
  kept = manager;
}

/**
 * @param {import("../main.js").StepContext} ctx
 */
export async function stepAutofillAfterClose(ctx) {
  const { assert } = ctx;
  console.log('--- 自动填充：页面销毁之后 ---');
  const manager = kept;
  if (manager === null) {
    assert('前一部分留下了页面的 AutofillManager', false, true);
    return;
  }
  assert('页面已经销毁了', application.activities.every((a) => a.autofillManager !== manager), true);
  assert('销毁之后 isEnabled 还读得到', typeof manager.isEnabled, 'boolean');
  assert('销毁之后 commit 抛 InvalidStateError', thrown(() => manager.commit()), 'InvalidStateError');
  assert('销毁之后 cancel 抛 InvalidStateError', thrown(() => manager.cancel()), 'InvalidStateError');
  assert('销毁之后 requestAutofill 抛 InvalidStateError',
         thrown(() => manager.requestAutofill(new EditText())), 'InvalidStateError');
}
