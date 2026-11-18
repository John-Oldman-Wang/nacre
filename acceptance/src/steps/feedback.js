// Haptic feedback: UIImpactFeedbackGenerator, UISelectionFeedbackGenerator,
// UINotificationFeedbackGenerator.

import { panelRow, systemPanel } from './pasteboard.js';

/** @param {import("../main.js").StepContext} ctx */
export function stepFeedback(ctx) {
  const { assert, vc } = ctx;
  // ===== Haptic feedback =====
  //
  // Makes the phone vibrate. The simulator has no vibration, so all that can be checked
  // automatically is "can be created, calls don't throw, invalid input throws"; whether it vibrated
  // can only be felt by hand on a real device.
  console.log('--- 触感反馈 ---');

  // ---- None of the four classes can be new'd ----
  for (const Kind of [UIFeedbackGenerator, UIImpactFeedbackGenerator,
                      UISelectionFeedbackGenerator, UINotificationFeedbackGenerator]) {
    try {
      // @ts-expect-error the constructor is not public
      new Kind();
      console.log('  ✗ ' + Kind.name + ' 居然能 new');
    } catch (err) {
      console.log('  ✓ ' + Kind.name + ' 不能 new:', err.message);
    }
  }

  // ---- Factories ----
  const host = vc.view;
  const impact = UIImpactFeedbackGenerator.feedbackGeneratorWithStyle('medium', { forView: host });
  assert('撞击：工厂给的是 UIImpactFeedbackGenerator',
         impact instanceof UIImpactFeedbackGenerator, true);
  assert('它也是 UIFeedbackGenerator', impact instanceof UIFeedbackGenerator, true);
  const selection = UISelectionFeedbackGenerator.feedbackGeneratorForView(host);
  assert('选择：工厂给的是 UISelectionFeedbackGenerator',
         selection instanceof UISelectionFeedbackGenerator, true);
  const notification = UINotificationFeedbackGenerator.feedbackGeneratorForView(host);
  assert('通知：工厂给的是 UINotificationFeedbackGenerator',
         notification instanceof UINotificationFeedbackGenerator, true);
  assert('每次调工厂得到新的对象',
         UISelectionFeedbackGenerator.feedbackGeneratorForView(host) !== selection, true);

  // All five styles can be created
  let made = 0;
  for (const style of /** @type {const} */ (['light', 'medium', 'heavy', 'soft', 'rigid'])) {
    const g = UIImpactFeedbackGenerator.feedbackGeneratorWithStyle(style, { forView: host });
    if (g instanceof UIImpactFeedbackGenerator) made += 1;
  }
  assert('五种力度都建得出来', made, 5);

  // ---- Invalid input must throw ----
  try {
    // @ts-expect-error no such style
    UIImpactFeedbackGenerator.feedbackGeneratorWithStyle('strong', { forView: host });
    console.log('  ✗ 不认识的力度居然通过了');
  } catch (err) {
    console.log('  ✓ 不认识的力度被拒:', err.message);
  }
  try {
    // @ts-expect-error missing forView
    UIImpactFeedbackGenerator.feedbackGeneratorWithStyle('light', {});
    console.log('  ✗ 缺 forView 居然通过了');
  } catch (err) {
    console.log('  ✓ 缺 forView 被拒:', err.message);
  }
  try {
    // @ts-expect-error requires a view
    UISelectionFeedbackGenerator.feedbackGeneratorForView(UIDevice.currentDevice);
    console.log('  ✗ 不是视图居然通过了');
  } catch (err) {
    console.log('  ✓ 参数不是视图被拒:', err.message);
  }

  // ---- Calls: no vibration on the simulator, but they must not throw ----
  let calls = 0;
  impact.prepare(); calls += 1;
  impact.impactOccurred(); calls += 1;
  impact.impactOccurredWithIntensity(0.5); calls += 1;
  impact.impactOccurredWithIntensity(0); calls += 1;
  impact.impactOccurredWithIntensity(1); calls += 1;
  selection.prepare(); calls += 1;
  selection.selectionChanged(); calls += 1;
  notification.prepare(); calls += 1;
  for (const type of /** @type {const} */ (['success', 'warning', 'error'])) {
    notification.notificationOccurred(type); calls += 1;
  }
  assert('十一次调用都没抛', calls, 11);

  try {
    impact.impactOccurredWithIntensity(2);
    console.log('  ✗ 强度 2 居然通过了');
  } catch (err) {
    console.log('  ✓ 强度超出 0 到 1 被拒:', err.message);
  }
  try {
    // @ts-expect-error intensity must be a number
    impact.impactOccurredWithIntensity('max');
    console.log('  ✗ 字符串强度居然通过了');
  } catch (err) {
    console.log('  ✓ 强度转不出数被拒:', err.message);
  }
  try {
    // @ts-expect-error no such notification type
    notification.notificationOccurred('info');
    console.log('  ✗ 不认识的通知类型居然通过了');
  } catch (err) {
    console.log('  ✓ 不认识的通知类型被拒:', err.message);
  }

  // ---- On screen: two rows of buttons; only tapping them on a real device tells whether it
  // vibrated ----
  const panel = systemPanel(ctx);
  /** @param {UIImpactFeedbackStyle} style */
  const hit = (style) => {
    const g = UIImpactFeedbackGenerator.feedbackGeneratorWithStyle(style, { forView: panel });
    return () => {
      g.impactOccurred();
      console.log('  ✓ 真实触摸：撞击 ' + style);
    };
  };
  panelRow(panel, [['轻', hit('light')], ['中', hit('medium')], ['重', hit('heavy')]]);
  const pick = UISelectionFeedbackGenerator.feedbackGeneratorForView(panel);
  const notify = UINotificationFeedbackGenerator.feedbackGeneratorForView(panel);
  panelRow(panel, [
    ['选择', () => { pick.selectionChanged(); console.log('  ✓ 真实触摸：选择'); }],
    ['成功', () => { notify.notificationOccurred('success'); console.log('  ✓ 真实触摸：通知 success'); }],
    ['失败', () => { notify.notificationOccurred('error'); console.log('  ✓ 真实触摸：通知 error'); }],
  ]);
  console.log('  ✓ 面板里多了两排按钮：轻 / 中 / 重，选择 / 成功 / 失败');
}
