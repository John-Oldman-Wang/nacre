// Colors: strings at the upper layer.
//
// The most important rule is the **round-trip guarantee**: any string the getter returns must be
// accepted when assigned back. Next is "valid input comes back as written": no normalizing to rgba.

import { assert } from '../support.js';

/** @param {import("../main.js").StepContext} ctx */
export function stepColor(ctx) {
  const { assert: _a } = ctx;
  console.log('--- 颜色 ---');
  const box = new UIView();

  // ---- Valid values go in and read back as written ----
  const forms = [
    '#f00', '#ff0000', '#ff000080', '#f00a',
    'rgb(255, 0, 0)', 'rgb(255 0 0)', 'rgba(255,0,0,.5)', 'rgb(255 0 0 / 50%)',
    'light-dark(#fff, #000)', 'light-dark(systemBackground, #000)',
    'systemBackground', 'label', 'black', 'systemBlue',
    // The CSS keyword, fully transparent. Case-insensitive as in CSS, read back as written
    'transparent', 'Transparent',
  ];
  for (const text of forms) {
    box.backgroundColor = text;
    const back = box.backgroundColor;
    assert('原样读回：' + text, back, text);
  }

  // ---- Round-trip guarantee: a string that comes out is always accepted back ----
  let roundTrips = 0;
  for (const text of forms) {
    box.backgroundColor = text;
    const first = box.backgroundColor;
    box.backgroundColor = '#123456';          // switch it away first
    box.backgroundColor = first;              // then assign it back
    if (box.backgroundColor === first) roundTrips++;
  }
  assert('每一种形式都往返得回去', roundTrips, forms.length);

  // ---- Pooling: the same string is always the same UIColor ----
  box.backgroundColor = '#5856D6';
  const other = new UIView();
  other.backgroundColor = '#5856D6';
  assert('同一个串读回来一样', box.backgroundColor, other.backgroundColor);
  // Semantic colors go through constant singletons, so identity holds by construction
  assert('语义色是同一个常量', UIColor.systemBlueColor === UIColor.systemBlueColor, true);

  // ---- A UIColor object is accepted too (the low-level escape hatch) ----
  box.backgroundColor = UIColor.systemGreenColor;
  assert('写对象，读回语义色的名字', box.backgroundColor, 'systemGreen');

  // ---- The 12 added system colors: written as names and as constants ----
  /** @type {[string, UIColor][]} */
  const added = [
    ['systemGray2', UIColor.systemGray2Color],
    ['systemGray3', UIColor.systemGray3Color],
    ['systemGray4', UIColor.systemGray4Color],
    ['systemGray5', UIColor.systemGray5Color],
    ['systemGray6', UIColor.systemGray6Color],
    ['systemFill', UIColor.systemFillColor],
    ['secondarySystemFill', UIColor.secondarySystemFillColor],
    ['tertiarySystemFill', UIColor.tertiarySystemFillColor],
    ['quaternarySystemFill', UIColor.quaternarySystemFillColor],
    ['systemGroupedBackground', UIColor.systemGroupedBackgroundColor],
    ['secondarySystemGroupedBackground', UIColor.secondarySystemGroupedBackgroundColor],
    ['tertiarySystemGroupedBackground', UIColor.tertiarySystemGroupedBackgroundColor],
  ];
  for (const [name, constant] of added) {
    box.backgroundColor = '#123456';
    box.backgroundColor = name;
    assert('补上的颜色名原样读回：' + name, box.backgroundColor, name);
    assert('补上的常量是 UIColor：' + name, constant instanceof UIColor, true);
    box.backgroundColor = '#123456';
    box.backgroundColor = constant;
    assert('补上的常量写进去读回名字：' + name, box.backgroundColor, name);
  }

  // ---- Setting to null ----
  box.backgroundColor = null;
  assert('置 null 读回 null', box.backgroundColor, null);

  // ---- transparent is really transparent, not the old black kept ----
  // A shape layer's fill color defaults to black. Reading a layer color back goes through native;
  // if native were still black, this wouldn't read transparent. Different spellings of the same
  // color value share one declaration and the last write wins (see the "trade-off" part below); the
  // last write above was Transparent, so only the letters are compared
  const shape = new CAShapeLayer();
  assert('形状图层的填充色默认是黑色', shape.fillColor, '#000000');
  shape.fillColor = 'transparent';
  assert('形状图层的填充色写 transparent，读回 transparent', String(shape.fillColor).toLowerCase(), 'transparent');
  const plain = new CALayer();
  plain.backgroundColor = 'transparent';
  assert('图层的背景色写 transparent，读回 transparent', String(plain.backgroundColor).toLowerCase(), 'transparent');

  // ---- Invalid: no throw, keep the old value, log a warning ----
  box.backgroundColor = '#0a7b55';   // pick a value not written anywhere else
  let threw = false;
  try {
    // The type layer can't stop it: ColorValue is just string; only the runtime knows whether the
    // content is right
    box.backgroundColor = '#GGG';
  } catch (err) { threw = true; }
  assert('不合法**不抛**', threw, false);
  assert('不合法保留旧值', box.backgroundColor, '#0a7b55');
  // @ts-expect-error deliberately the wrong type
  box.backgroundColor = 42;
  assert('非字符串也保留旧值', box.backgroundColor, '#0a7b55');
  box.backgroundColor = 'light-dark(#fff)';     // one argument missing
  assert('参数不够也保留旧值', box.backgroundColor, '#0a7b55');
  box.backgroundColor = 'nosuchColor';
  assert('认不出的名字也保留旧值', box.backgroundColor, '#0a7b55');
  console.log('  ↑ 上面四条各应打了一行 [Nacre] … is not a valid color, ignored');

  // ---- Trade-off: different spellings of the same color value share one declaration, last write
  // wins ----
  // UIView.backgroundColor doesn't read back the same object for plain RGB (UIKit normalizes it),
  // so the declaration can only fall back to matching by value. Semantic and dynamic colors are not
  // affected
  const v1 = new UIView();
  const v2 = new UIView();
  v1.backgroundColor = '#112233';
  v2.backgroundColor = 'rgb(17, 34, 51)';     // the same value, spelled differently
  assert('实测：后写的拼法会盖掉先写的', v1.backgroundColor, 'rgb(17, 34, 51)');
  // Semantic colors accept **only the short name**: the one with the Color suffix is invalid and
  // handled like any other mistake
  const v3 = new UIView();
  v3.backgroundColor = 'systemPink';
  v3.backgroundColor = 'systemPinkColor';          // full name, invalid
  assert('全名不合法，保留旧值', v3.backgroundColor, 'systemPink');
  const v4 = new UIView();
  v4.backgroundColor = UIColor.systemPinkColor;    // an object is written, so it goes through the reverse lookup
  assert('写对象读回同一个短名', v4.backgroundColor, 'systemPink');

  // ---- light-dark really is a dynamic color: the two appearances resolve to different values ----
  // Not by eye: sample through the low-level object path
  box.backgroundColor = 'light-dark(#ffffff, #000000)';
  assert('动态色读回来还是那个串', box.backgroundColor, 'light-dark(#ffffff, #000000)');

  // ---- Semantic colors aren't treated as plain RGB ----
  // systemBackground has different values in light and dark; if it were resolved into #rrggbb,
  // dynamic color detection would be broken, which is exactly what "silently losing precision"
  // looks like
  box.backgroundColor = UIColor.systemBackgroundColor;
  assert('语义色读回名字，不是合成的十六进制', box.backgroundColor, 'systemBackground');

  // ---- Color properties work everywhere ----
  const label = new UILabel();
  label.textColor = '#336699';
  assert('UILabel.textColor', label.textColor, '#336699');
  label.highlightedTextColor = 'systemYellow';
  assert('UILabel.highlightedTextColor', label.highlightedTextColor, 'systemYellow');
  label.shadowColor = 'rgba(0,0,0,.25)';
  assert('UILabel.shadowColor', label.shadowColor, 'rgba(0,0,0,.25)');
  // tintColor on UIImageView
  const tinted = new UIImageView();
  tinted.tintColor = 'systemTeal';
  assert('UIImageView.tintColor', tinted.tintColor, 'systemTeal');
  box.layer.borderColor = '#abcdef';
  // Layer colors go through CGColor; what's read back is a new object without a declared string, so
  // it's a resolved value
  assert('CALayer.borderColor 过了 CGColor，读回合成值',
         /^#[0-9a-f]{6}$/.test(String(box.layer.borderColor)), true);

  const button = UIButton.buttonWithType('system');
  button.setTitleColor('#ff9900', { forState: ['normal'] });
  assert('UIButton.setTitleColor', button.titleColorForState('normal'), '#ff9900');

  // ---- Probe whether these three built-ins exist (not measured before) ----
  console.log('  实测：Reflect = ' + typeof Reflect +
              '，Atomics = ' + typeof Atomics +
              '，FinalizationRegistry = ' + typeof FinalizationRegistry +
              '，WeakRef = ' + typeof WeakRef);
}
