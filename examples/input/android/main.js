/// <reference types="@nacrejs/types/android" />
//
// Text input and the keyboard: a single-line field, a digits-only field filtered with beforeinput,
// the keyboard's action key, and a multi-line field. A bar under the page follows the keyboard frame
// by frame (the window insets animation events) while the page shrinks above it.

const MAX_DIGITS = 6;
const GRAY = '#6b7280';

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  // The system does not push the activity up when the keyboard comes; this code moves things itself
  activity.softInputAdjust = 'resize';

  /** @param {string} text @param {number} size @param {string} color @param {number} [weight] */
  const label = (text, size, color, weight = 400) => {
    const view = new TextView();
    view.text = text;
    view.textSize = size;
    view.textColor = color;
    view.typeface = Typeface.create(null, { weight });
    return view;
  };
  // The page: a scroll view holding a column of sections
  const scroller = new ScrollView();
  scroller.layout = { width: 'matchParent', height: 0, weight: 1 };
  const column = new LinearLayout();
  column.orientation = 'vertical';
  Object.assign(column, { paddingStart: 20, paddingEnd: 20, paddingBottom: 24 });
  scroller.contentView = column;
  column.addView(label('Text input', 28, '#111827', 700));
  // A titled section: heading, field, caption. Returns the caption
  /** @param {string} title @param {EditText} field @param {string} note */
  const section = (title, field, note) => {
    // A new text field has no background and no padding: give it a fill, corners and padding
    const look = new GradientDrawable();
    look.color = '#f2f3f5';
    look.cornerRadius = 8;
    field.background = look;
    field.textSize = 17;
    Object.assign(field, { paddingStart: 12, paddingEnd: 12, paddingTop: 10, paddingBottom: 10 });
    field.layout = { width: 'matchParent', margin: { top: 8, bottom: 6 } };
    const caption = label(note, 14, GRAY);
    const box = new LinearLayout();
    box.orientation = 'vertical';
    box.layout = { width: 'matchParent', margin: { top: 28 } };
    box.addView(label(title, 18, '#111827', 600));
    box.addView(field);
    box.addView(caption);
    column.addView(box);
    return caption;
  };

  // 1. Single line (fields are multi-line by default). Next's default action focuses the next field
  const name = new EditText();
  name.hint = 'Your name';
  name.isMultiline = false;
  name.imeAction = 'next';
  section('Single line', name, 'The action key says Next and moves on to the code.');

  // 2. beforeinput comes before each change; preventDefault() rejects it, so the character never shows
  const code = new EditText();
  code.hint = 'Code';
  code.inputType = 'phone';   // a dial pad: digits, plus * # + to try the filter on
  code.imeAction = 'next';
  const codeHint = section('Digits only', code, `0 / ${MAX_DIGITS} digits`);
  code.addEventListener('beforeinput', (ev) => {
    if (ev.isComposing) return;   // text an input method is still composing cannot be rejected
    const next = code.text.slice(0, ev.start) + ev.data + code.text.slice(ev.end);
    const problem = /[^0-9]/.test(ev.data) ? `"${ev.data}" is not a digit`
      : next.length > MAX_DIGITS ? `At most ${MAX_DIGITS} digits` : null;
    if (problem === null) return;
    ev.preventDefault();
    codeHint.text = problem;
    codeHint.textColor = '#dc2626';
    console.log('rejected: ' + problem);
  });
  code.addEventListener('input', () => {
    codeHint.text = `${code.text.length} / ${MAX_DIGITS} digits`;
    codeHint.textColor = GRAY;
  });

  // 3. The action key says Done: preventDefault() skips the system's handling; hide and submit
  const email = new EditText();
  email.hint = 'you@example.com';
  email.inputType = 'email';
  email.isMultiline = false;
  email.imeAction = 'done';
  section('Action key: Done', email, 'Done hides the keyboard and submits.');
  email.addEventListener('imeaction', (ev) => {
    ev.preventDefault();
    email.blur();
    console.log(`submitted: ${name.text}, code ${code.text}, ${email.text}`);
  });

  // 4. Multi-line: Enter inserts a line break
  const notes = new EditText();
  notes.hint = 'Notes';
  notes.minLines = 4;
  notes.gravity = ['top', 'start'];
  section('Multi-line', notes, 'Enter starts a new line; Hide keyboard puts the keyboard away.');

  // The bar under the page: tapping it hides the keyboard
  const bar = label('Hide keyboard', 16, '#2563eb', 600);
  bar.gravity = ['end'];
  bar.background = new ColorDrawable('#f2f3f5');
  Object.assign(bar, { paddingStart: 20, paddingEnd: 20, paddingTop: 14 });
  bar.layout = { width: 'matchParent' };
  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.addView(scroller);
  root.addView(bar);
  activity.contentView = root;
  // Blurring a container blurs the focused field inside it, which hides the keyboard
  bar.addEventListener('click', () => root.blur());

  // Lay out from the window insets (dp). `ime` is the keyboard's share of the bottom edge, navigation
  // bar included: the bar's bottom padding follows it, so the bar rides on the keyboard
  /** @param {WindowInsets} insets */
  const place = (insets) => {
    root.paddingTop = insets.systemBars.top;
    const { systemBars: bars, displayCutout: cutout } = insets;   // in landscape: the sides too
    root.paddingStart = root.paddingEnd = Math.max(bars.left, bars.right, cutout.left, cutout.right);
    bar.paddingBottom = 14 + Math.max(insets.ime.bottom, insets.systemBars.bottom);
  };

  // While the keyboard slides, lay out from each frame's insets, in the same frame as the keyboard
  let animating = false;
  activity.addEventListener('windowinsetsanimationprepare', () => { animating = true; });
  activity.addEventListener('windowinsetsanimationprogress', (ev) => {
    if (ev.windowInsets !== null) place(ev.windowInsets);
  });
  activity.addEventListener('windowinsetsanimationend', () => {
    animating = false;
    const insets = activity.windowInsets;   // final: a back gesture given up halfway brings it back
    if (insets !== null) place(insets);
    // The page has its final height: scroll the edited field's whole section into view
    const editing = [name, code, email, notes].find((field) => field.isFocused === true);
    if (editing !== undefined && editing.parent !== null) scroller.scrollToDescendant(editing.parent);
  });
  // Changes without an animation: the first insets, switching to the emoji panel, rotating
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets !== null && !animating) place(insets);
  });

  console.log('input example ready');
});
