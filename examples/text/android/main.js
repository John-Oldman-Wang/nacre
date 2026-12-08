/// <reference types="@nacrejs/types/android" />
//
// Text and typography with TextView and Typeface: sizes and weights (tap a line to step through the
// weights), the font families Android ships with, a font file of your own from assets/, multi-line
// truncation (tap the paragraph to expand it), text shadows and line height. Lengths and text sizes
// are in dp (density-independent pixels).
// The runtime exposes no styled spans, so each TextView shows its whole text in one style.

const PARAGRAPH = 'There is no DOM and no CSS here. A TextView wraps its text to its width and stops ' +
  'after maxLines lines; with ellipsize set to "end", the last line ends with an ellipsis. Set ' +
  'maxLines to null and the view grows to show every line, pushing the sections below it down the page.';
const TEXT = '#1f2328';
const MUTED = '#6b7280';
const ACCENT = '#1a73e8';
// A font file of your own: assets/fonts/Righteous-Regular.ttf, under the SIL Open Font License
// (assets/fonts/OFL.txt). Read once, then given to any number of views
const RIGHTEOUS = Typeface.createFromAsset('fonts/Righteous-Regular.ttf');

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;

  // A ScrollView holds one child: a vertical LinearLayout with every sample as a row
  const scroller = new ScrollView();
  scroller.background = new ColorDrawable('#ffffff');
  const column = new LinearLayout();
  column.orientation = 'vertical';
  column.clipChildren = false;   // let blurred shadows spill past each TextView's box instead of being cut
  scroller.contentView = column;
  activity.contentView = scroller;

  // The window reaches under the status bar and navigation bar: pad the content clear of them
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    const bars = insets.systemBars;
    const cutout = insets.displayCutout;
    const side = 20 + Math.max(bars.left, bars.right, cutout.left, cutout.right);
    column.paddingStart = side;
    column.paddingEnd = side;
    column.paddingTop = Math.max(bars.top, cutout.top) + 16;
    column.paddingBottom = bars.bottom + 32;
  });

  /** Adds a TextView as the next row. @param {string} text @param {number} size @param {string} [color] */
  function add(text, size, color = TEXT) {
    const view = new TextView();
    view.text = text;
    view.textSize = size;   // dp; it also grows with the system font size setting
    view.textColor = color;
    view.layout.margin = { top: 10 };
    column.addView(view);
    return view;
  }
  /** @param {string} title */
  function section(title) {
    const header = add(title.toUpperCase(), 13, MUTED);
    header.typeface = Typeface.create(null, { weight: 600 });
    header.letterSpacing = 0.08;   // in em, a fraction of the text size
    header.layout.margin = { top: column.children.length > 1 ? 36 : 0 };
  }

  section('Sizes and weights');
  // Weights run from 1 to 1000: 400 is regular, 700 bold. null is the default font family
  const ladder = [[12, 300], [14, 400], [16, 500], [20, 600], [24, 700], [30, 800], [34, 900]];
  for (const [size, weight] of ladder) {
    add(`${size} dp, weight ${weight}`, size).typeface = Typeface.create(null, { weight });
  }
  let weight = 400;
  const stepper = add('', 22, ACCENT);
  const showWeight = () => {
    stepper.text = `Tap me: weight ${weight}`;
    stepper.typeface = Typeface.create(null, { weight });
  };
  showWeight();
  stepper.addEventListener('click', () => { weight = weight === 900 ? 100 : weight + 100; showWeight(); });

  section('Font families');
  // Families from the phone's system font list; a phone without one falls back to the default font
  const families = ['sans-serif', 'serif', 'monospace', 'sans-serif-condensed', 'serif-monospace',
    'sans-serif-smallcaps', 'casual', 'cursive'];
  for (const family of families) {
    add(`${family}: The quick brown fox`, 18).typeface = Typeface.create(family);
  }
  add('serif, italic: The quick brown fox', 18).typeface = Typeface.create('serif', { italic: true });
  add('From assets/: Righteous, The quick brown fox', 22).typeface = RIGHTEOUS;

  section('Truncation');
  const paragraph = add(PARAGRAPH, 16);
  paragraph.maxLines = 3;
  paragraph.ellipsize = 'end';   // without it the text is cut off with no ellipsis
  const hint = add('Tap the paragraph to expand', 13, ACCENT);
  let expanded = false;
  const toggle = () => {
    expanded = !expanded;
    paragraph.maxLines = expanded ? null : 3;   // null means no limit; the rows below move down
    hint.text = expanded ? 'Tap to collapse' : 'Tap the paragraph to expand';
    console.log(expanded ? 'paragraph expanded' : 'paragraph collapsed');
  };
  paragraph.addEventListener('click', toggle);
  hint.addEventListener('click', toggle);
  // One line each: ellipsize chooses where the ellipsis goes
  add('Ellipsis at the start, middle and end:', 13, MUTED);
  /** @type {Ellipsize[]} */
  const modes = ['start', 'middle', 'end'];
  for (const mode of modes) {
    const line = add('START of a sentence that is much too long to fit on one line, and then its END', 16);
    line.maxLines = 1;
    line.ellipsize = mode;
  }

  section('Text shadow');
  // radius is the blur, dx and dy the offset, all in dp. A radius of 0 would remove the shadow
  const heavy = Typeface.create(null, { weight: 800 });
  const shadows = [
    { text: 'Crisp shadow', color: '#f57c00', shadow: { radius: 1, dx: 2, dy: 2, color: '#6d4c41' } },
    { text: 'Soft shadow', color: TEXT, shadow: { radius: 6, dx: 0, dy: 3, color: '#00000073' } },
    { text: 'Glow', color: TEXT, shadow: { radius: 10, dx: 0, dy: 0, color: '#ff4081' } },
  ];
  for (const { text, color, shadow } of shadows) {
    const view = add(text, 30, color);
    view.typeface = heavy;
    view.textShadow = shadow;
  }

  section('Line height');
  // lineHeight is the full height of every line, in dp; null keeps the font's own
  const lineHeights = [{ title: 'Tight, lineHeight 20', lineHeight: 20 }, { title: 'Loose, lineHeight 32', lineHeight: 32 }];
  for (const { title, lineHeight } of lineHeights) {
    const view = add(`${title}. The same 16 dp text, with more or less room between its lines.`, 16);
    view.lineHeight = lineHeight;
  }

  console.log('text example ready');
});
