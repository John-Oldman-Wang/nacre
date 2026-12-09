/// <reference types="@nacrejs/types/android" />
// Layout on Android: FrameLayout gravity, ConstraintLayout, LinearLayout weights, wrapContent and windowInsets.

application.addEventListener('activitycreate', (e) => {
  const container = layoutPage(e.activity);

  // 1. Centering: in a FrameLayout each child places itself with layout.gravity
  const stage = new FrameLayout();
  stage.background = rounded('#e4e7f0', 12);
  stage.layout = { height: 140 };
  const centered = Box('#3b82f6', 'centered');
  centered.layout = { width: 120, height: 72, gravity: ['centerHorizontal', 'centerVertical'] };
  stage.addView(centered);
  add(container, '1. Centering', 'FrameLayout + layout.gravity stays centered at any size.', stage);

  // 2. Fixed size + flexible: ConstraintLayout stretches a child between two edges
  const pair = new ConstraintLayout();
  const fixed = Box('#f59e0b', '96 × 64');
  fixed.layout = { width: 96, height: 64, constraints: { start: 'parent', top: 'parent' } };
  const rest = Box('#14b8a6', 'the rest');
  rest.layout = {
    width: 'matchConstraint', height: 64, margin: { start: 12 },
    constraints: { start: { to: fixed, edge: 'end' }, end: 'parent', top: 'parent' },
  };
  rest.addEventListener('layoutchange', () => {
    const f = rest.frame;
    if (f !== null) rest.text = `the rest: ${Math.round(f.width)} dp`;
  });
  pair.addView(fixed);
  pair.addView(rest);
  add(container, '2. Fixed size + matchConstraint', '96 × 64 dp next to matchConstraint in ConstraintLayout.', pair);

  // 3. Equal widths: LinearLayout shares remaining width by weight
  const row = new LinearLayout();
  row.layout = { height: 64 };
  ['#ef4444', '#22c55e', '#a855f7'].forEach((color, i) => {
    const box = Box(color, 'weight 1');
    box.layout = { width: 0, height: 'matchParent', weight: 1, margin: { start: i === 0 ? 0 : 8 } };
    box.addEventListener('click', () => {
      box.layout.weight = box.layout.weight === 1 ? 2 : 1;
      box.text = `weight ${box.layout.weight}`;
      console.log(`box ${i + 1} now has weight ${box.layout.weight}`);
    });
    row.addView(box);
  });
  add(container, '3. Equal widths (weight)', 'Tap any box to toggle its weight between 1 and 2.', row);

  // 4. Sized by content: wrapContent lets text + padding decide the box size
  const short = 'Tap me';
  const long = 'Now I am too long for one line, so I wrap, and everything below moves down.';
  const bubble = Label(short, 17, '#ffffff');
  bubble.background = rounded('#6366f1', 16);
  Object.assign(bubble, { paddingStart: 16, paddingEnd: 16, paddingTop: 12, paddingBottom: 12 });
  bubble.layout = { width: 'wrapContent', height: 'wrapContent' };
  bubble.addEventListener('click', () => { bubble.text = bubble.text === short ? long : short; });
  add(container, '4. Sized by content', 'width and height set to wrapContent. Tap the bubble.', bubble);

  // 5. Window insets: read system bars, cutout and IME heights whenever insets change
  const insetsText = Label('Waiting for window insets...', 13, '#1b1f2a');
  insetsText.typeface = Typeface.MONOSPACE;
  insetsText.background = rounded('#fff8e1', 12);
  Object.assign(insetsText, { paddingStart: 12, paddingEnd: 12, paddingTop: 12, paddingBottom: 12 });
  e.activity.addEventListener('windowinsetschange', () => {
    const insets = e.activity.windowInsets;
    if (insets === null) return;
    const c = e.activity.configuration;
    const r = (/** @type {number} */ v) => Math.round(v * 10) / 10;
    const lines = INSET_KINDS.map((kind) => {
      const i = insets[kind];
      return kind.padEnd(16) + [i.left, i.top, i.right, i.bottom].map(r).join(' / ');
    });
    insetsText.text = `window ${c.screenWidth} × ${c.screenHeight} dp\n` + lines.join('\n');
  });
  add(container, '5. Window insets', 'activity.windowInsets on every windowinsetschange (dp).', insetsText);

  console.log('layout example ready');
});

// ---- Helpers & page layout ----
const INSET_KINDS = /** @type {const} */ (['systemBars', 'statusBars', 'navigationBars', 'displayCutout', 'ime',
  'systemGestures', 'tappableElement']);

/** @param {string} text @param {number} size @param {string} color */
function Label(text, size, color) {
  const view = new TextView();
  view.text = text;
  view.textSize = size;
  view.textColor = color;
  return view;
}

/** @param {string} color @param {number} radius */
function rounded(color, radius) {
  const shape = new GradientDrawable();
  shape.color = color;
  shape.cornerRadius = radius;
  return shape;
}

/** @param {string} color @param {string} caption */
function Box(color, caption) {
  const box = Label(caption, 14, '#ffffff');
  box.gravity = ['centerHorizontal', 'centerVertical'];
  box.background = rounded(color, 8);
  return box;
}

/** @param {LinearLayout} container @param {string} title @param {string} note @param {View} body */
function add(container, title, note, body) {
  const heading = Label(title, 18, '#1b1f2a');
  heading.layout.margin = { top: 26 };
  const hint = Label(note, 14, '#5c6370');
  hint.layout.margin = { top: 4, bottom: 8 };
  container.addView(heading);
  container.addView(hint);
  container.addView(body);
}

/** @param {Activity} activity */
function layoutPage(activity) {
  const column = new LinearLayout();
  column.orientation = 'vertical';
  const scroller = new ScrollView();
  scroller.background = new ColorDrawable('#f4f5fa');
  scroller.contentView = column;
  activity.contentView = scroller;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    const { systemBars: bars, displayCutout: cutout } = insets;
    const left = Math.max(bars.left, cutout.left) + 20;
    const right = Math.max(bars.right, cutout.right) + 20;
    const rtl = activity.configuration.layoutDirection === 'rtl';
    column.paddingStart = rtl ? right : left;
    column.paddingEnd = rtl ? left : right;
    column.paddingTop = Math.max(bars.top, cutout.top) + 16;
    column.paddingBottom = Math.max(bars.bottom, cutout.bottom) + 32;
  });
  return column;
}
