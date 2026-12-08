/// <reference types="@nacrejs/types/android" />
//
// Layout on Android: layout containers and window insets, on one page that scrolls.
//
// How big a view is and where it sits in its parent is written on the view itself
// (view.layout = { width, height, margin, weight, gravity, constraints }) and read by the parent:
// LinearLayout lines its children up in a row or a column, FrameLayout stacks them, and
// ConstraintLayout places them by lining up their edges. Lengths are in dp.

/** @param {string} text @param {number} size @param {string} color */
function makeText(text, size, color) {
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

/** A box with a centered caption: a text view with a background. @param {string} color @param {string} caption */
function makeBox(color, caption) {
  const box = makeText(caption, 14, '#ffffff');
  box.gravity = ['centerHorizontal', 'centerVertical'];   // where the text sits inside the box
  box.background = rounded(color, 8);
  return box;
}

const insetKinds = /** @type {const} */ (['systemBars', 'statusBars', 'navigationBars', 'displayCutout', 'ime',
  'systemGestures', 'tappableElement']);

// Activities come and go while the process lives on: build the screen for each one that arrives
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;

  // The page: a vertical LinearLayout inside a ScrollView, which holds exactly one content view
  const column = new LinearLayout();
  column.orientation = 'vertical';
  const scroller = new ScrollView();
  scroller.background = new ColorDrawable('#f4f5fa');
  scroller.contentView = column;

  /** @param {string} title @param {string} note @param {View} body */
  const addSection = (title, note, body) => {
    const heading = makeText(title, 20, '#1b1f2a');
    heading.layout.margin = { top: 28 };
    const hint = makeText(note, 14, '#5c6370');
    hint.layout.margin = { top: 4, bottom: 8 };
    column.addView(heading);
    column.addView(hint);
    column.addView(body);
  };

  column.addView(makeText('Layout', 32, '#1b1f2a'));

  // 1. Centering: in a FrameLayout each child places itself with its layout.gravity
  const stage = new FrameLayout();
  stage.background = rounded('#e4e7f0', 12);
  stage.layout = { height: 140 };   // the width is left to the column: as wide as it is
  const centered = makeBox('#3b82f6', 'centered');
  centered.layout = { width: 120, height: 72, gravity: ['centerHorizontal', 'centerVertical'] };
  stage.addView(centered);
  addSection('Centering', 'FrameLayout and layout.gravity: it stays in the middle whatever the stage size.', stage);

  // 2. A fixed size next to a box with no width: ConstraintLayout stretches it between two edges
  const pair = new ConstraintLayout();
  const fixed = makeBox('#f59e0b', '96 × 64');
  fixed.layout = { width: 96, height: 64, constraints: { start: 'parent', top: 'parent' } };
  const rest = makeBox('#14b8a6', 'the rest');
  rest.layout = {
    width: 'matchConstraint', height: 64, margin: { start: 12 },   // fills the space between its two edges
    constraints: { start: { to: fixed, edge: 'end' }, end: 'parent', top: 'parent' },
  };
  rest.addEventListener('layoutchange', () => {
    const f = rest.frame;   // where layout put it, in dp
    if (f !== null) rest.text = `the rest: ${Math.round(f.width)} dp`;
  });
  pair.addView(fixed);
  pair.addView(rest);
  addSection('Fixed size', "96 × 64 dp on any screen; the teal box is 'matchConstraint'. Rotate the phone to see.", pair);

  // 3. Equal widths: LinearLayout shares out its leftover space by weight
  const row = new LinearLayout();
  row.layout = { height: 64 };
  ['#ef4444', '#22c55e', '#a855f7'].forEach((color, i) => {
    const box = makeBox(color, 'weight 1');
    box.layout = { width: 0, height: 'matchParent', weight: 1, margin: { start: i === 0 ? 0 : 8 } };
    box.addEventListener('click', () => {
      box.layout.weight = box.layout.weight === 1 ? 2 : 1;
      box.text = `weight ${box.layout.weight}`;
      console.log(`box ${i + 1} now has weight ${box.layout.weight}`);
    });
    row.addView(box);
  });
  addSection('Equal widths', 'A LinearLayout row: width 0 and weight 1 on each box. Tap a box to give it weight 2.', row);

  // 4. Sized by content: 'wrapContent' both ways; the text decides the bubble's size
  const short = 'Tap me';
  const long = 'Now I am too long for one line, so I wrap, and everything below me moves down.';
  const bubble = makeText(short, 17, '#ffffff');
  bubble.background = rounded('#6366f1', 16);
  Object.assign(bubble, { paddingStart: 16, paddingEnd: 16, paddingTop: 12, paddingBottom: 12 });
  bubble.layout = { width: 'wrapContent', height: 'wrapContent' };
  bubble.addEventListener('click', () => {
    bubble.text = bubble.text === short ? long : short;
  });
  addSection('Sized by content', "width and height 'wrapContent': the text plus the padding. Tap the bubble.", bubble);

  // 5. Window insets: how much of each edge the system bars, cutout, keyboard and gestures take
  const insetsText = makeText('The insets arrive once the window is on screen', 13, '#1b1f2a');
  insetsText.typeface = Typeface.MONOSPACE;
  insetsText.background = rounded('#fff8e1', 12);
  Object.assign(insetsText, { paddingStart: 12, paddingEnd: 12, paddingTop: 12, paddingBottom: 12 });
  addSection('Window insets', 'activity.windowInsets, read again on every windowinsetschange (rotating, '
    + 'split screen, the keyboard). Left / top / right / bottom, in dp.', insetsText);

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    // The page reaches under the system bars; padding by them (or by the cutout where that is
    // bigger, in landscape) keeps its first and last lines clear of them
    const bars = insets.systemBars;
    const cutout = insets.displayCutout;
    const left = Math.max(bars.left, cutout.left) + 20;
    const right = Math.max(bars.right, cutout.right) + 20;
    const rtl = activity.configuration.layoutDirection === 'rtl';   // start is the right side then
    column.paddingStart = rtl ? right : left;
    column.paddingEnd = rtl ? left : right;
    column.paddingTop = Math.max(bars.top, cutout.top) + 16;
    column.paddingBottom = Math.max(bars.bottom, cutout.bottom) + 32;

    const c = activity.configuration;
    const r = (/** @type {number} */ v) => Math.round(v * 10) / 10;
    const lines = insetKinds.map((kind) => {
      const i = insets[kind];
      return kind.padEnd(16) + [i.left, i.top, i.right, i.bottom].map(r).join(' / ');
    });
    insetsText.text = `window ${c.screenWidth} × ${c.screenHeight} dp\n` + lines.join('\n');
  });

  activity.contentView = scroller;
  console.log('layout example ready');
});
