/// <reference types="@nacrejs/types/android" />
// Text on Android: start with a plain TextView, add fonts/truncation/shadows/lineHeight, then wrap as Text().

const PARAGRAPH = 'There is no DOM and no CSS here. A TextView wraps its text to its width and stops ' +
  'after maxLines lines; with ellipsize set to "end", the last line ends with an ellipsis. Set ' +
  'maxLines to null and the view grows to show every line, pushing the sections below it down the page.';
// A bundled font under assets/fonts/, loaded once and shared across views
const RIGHTEOUS = Typeface.createFromAsset('fonts/Righteous-Regular.ttf');

application.addEventListener('activitycreate', (e) => {
  const container = layoutPage(e.activity);

  // 1. Simplest: a plain TextView
  const hello = new TextView();
  hello.text = 'Hello, Nacre';
  hello.textSize = 24;
  hello.typeface = Typeface.create(null, { weight: 700 });
  hello.textColor = '#1f2328';
  add(container, '1. Simple text view', hello);

  // 2. Sizes, weights, system families and a custom font from assets/
  const weights = [[14, 400], [18, 600], [24, 700], [30, 900]].map(([size, weight]) =>
    Text(`${size} dp, weight ${weight}`, { size, weight }));
  let step = 400;
  const stepper = Text('Tap me: weight 400', { size: 20, weight: step, color: '#1a73e8' });
  stepper.addEventListener('click', () => {
    step = step === 900 ? 100 : step + 100;
    stepper.text = `Tap me: weight ${step}`;
    stepper.typeface = Typeface.create(null, { weight: step });
  });
  const families = ['sans-serif', 'serif', 'monospace'].map((family) =>
    Text(`${family}: The quick brown fox`, { size: 17, typeface: Typeface.create(family) }));
  const customFont = Text('assets/ Righteous, The quick brown fox', { size: 21, typeface: RIGHTEOUS });
  add(container, '2. Weights, families & custom font', ...weights, stepper, ...families, customFont);

  // 3. Multi-line truncation (tap to expand) & ellipsis placement
  const paragraph = Text(PARAGRAPH, { size: 16 });
  paragraph.maxLines = 3;
  paragraph.ellipsize = 'end';
  const hint = Text('Tap the paragraph to expand', { size: 13, color: '#1a73e8' });
  let expanded = false;
  const toggle = () => {
    expanded = !expanded;
    paragraph.maxLines = expanded ? null : 3;
    hint.text = expanded ? 'Tap to collapse' : 'Tap the paragraph to expand';
    console.log(expanded ? 'paragraph expanded' : 'paragraph collapsed');
  };
  paragraph.addEventListener('click', toggle);
  hint.addEventListener('click', toggle);
  /** @type {Ellipsize[]} */
  const modes = ['start', 'middle', 'end'];
  const clipped = modes.map((mode) => {
    const line = Text('START of a sentence too long for one line, and then its END', { size: 15 });
    line.maxLines = 1;
    line.ellipsize = mode;
    return line;
  });
  add(container, '3. Truncation & ellipsize', paragraph, hint, ...clipped);

  // 4. Text shadow and line height
  const heavy = Typeface.create(null, { weight: 800 });
  const crisp = Text('Crisp shadow', { size: 28, color: '#f57c00', typeface: heavy });
  crisp.textShadow = { radius: 1, dx: 2, dy: 2, color: '#6d4c41' };
  const soft = Text('Soft shadow', { size: 28, typeface: heavy });
  soft.textShadow = { radius: 6, dx: 0, dy: 3, color: '#00000073' };
  const glow = Text('Glow', { size: 28, typeface: heavy });
  glow.textShadow = { radius: 10, dx: 0, dy: 0, color: '#ff4081' };
  const loose = Text('Loose, lineHeight 32 dp.\nMore room between the lines.', { size: 16 });
  loose.lineHeight = 32;
  add(container, '4. Shadow & lineHeight', crisp, soft, glow, loose);

  // 5. Put repeated TextView configuration behind one small Text() helper
  add(container, '5. Wrapped as Text({ size, weight, color })',
    Text('One declarative call builds any text view above.', { size: 16, weight: 600, color: '#0f766e' }));

  console.log('text example ready');
});

/** Small wrapper built on TextView.
 * @param {string} value @param {{ size?: number, weight?: number, color?: string, typeface?: Typeface }} [options] */
function Text(value, { size = 16, weight = 400, color = '#1f2328', typeface } = {}) {
  const view = new TextView();
  view.text = value;
  view.textSize = size;
  view.textColor = color;
  view.typeface = typeface ?? Typeface.create(null, { weight });
  return view;
}

// ---- Page layout ----
/** @param {LinearLayout} container @param {string} title @param {...View} views */
function add(container, title, ...views) {
  const heading = Text(title.toUpperCase(), { size: 13, weight: 600, color: '#6b7280' });
  heading.letterSpacing = 0.08;
  const block = new LinearLayout();
  block.orientation = 'vertical';
  block.clipChildren = false;
  block.layout = { width: 'matchParent', margin: { bottom: 26 } };
  block.addView(heading);
  for (const view of views) {
    view.layout.margin = { top: 8 };
    block.addView(view);
  }
  container.addView(block);
}

/** @param {Activity} activity */
function layoutPage(activity) {
  const column = new LinearLayout();
  column.orientation = 'vertical';
  column.clipChildren = false;
  const scroller = new ScrollView();
  scroller.background = new ColorDrawable('#ffffff');
  scroller.contentView = column;
  activity.contentView = scroller;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    const { systemBars: bars, displayCutout: cutout } = insets;
    const side = 20 + Math.max(bars.left, bars.right, cutout.left, cutout.right);
    column.paddingStart = side;
    column.paddingEnd = side;
    column.paddingTop = Math.max(bars.top, cutout.top) + 16;
    column.paddingBottom = bars.bottom + 32;
  });
  return column;
}
