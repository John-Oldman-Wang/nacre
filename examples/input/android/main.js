/// <reference types="@nacrejs/types/android" />
// Text input on Android: start with a plain EditText, add IME actions, beforeinput filtering,
// multi-line input with insets animation, then wrap repeated setup in Field().

application.addEventListener('activitycreate', (e) => {
  const container = layoutPage(e.activity);

  // 1. Simplest: a single-line text field
  const name = styleField(new EditText());
  name.hint = 'Your name';
  name.isMultiline = false;
  name.imeAction = 'next';
  add(container, '1. Single line', name);

  // 2. Input type & Done action key
  const email = styleField(new EditText());
  email.hint = 'you@example.com';
  email.inputType = 'email';
  email.isMultiline = false;
  email.imeAction = 'done';
  email.addEventListener('imeaction', (ev) => {
    ev.preventDefault();
    email.blur();
    console.log(`submitted: ${name.text}, ${email.text}`);
  });
  add(container, '2. Action key: Done', email);

  // 3. Filter input with beforeinput + preventDefault()
  const code = styleField(new EditText());
  code.hint = '6-digit code';
  code.inputType = 'phone';
  const codeHint = caption('0 / 6 digits');
  code.addEventListener('beforeinput', (ev) => {
    if (ev.isComposing) return;
    const next = code.text.slice(0, ev.start) + ev.data + code.text.slice(ev.end);
    const problem = /[^0-9]/.test(ev.data) ? `"${ev.data}" is not a digit` : next.length > 6 ? 'At most 6 digits' : null;
    if (problem === null) return;
    ev.preventDefault();
    codeHint.text = problem;
    codeHint.textColor = '#dc2626';
  });
  code.addEventListener('input', () => {
    codeHint.text = `${code.text.length} / 6 digits`;
    codeHint.textColor = '#6b7280';
  });
  add(container, '3. Digits only (beforeinput)', code, codeHint);

  // 4. Multi-line field
  const notes = styleField(new EditText());
  notes.hint = 'Notes';
  notes.minLines = 4;
  notes.gravity = ['top', 'start'];
  add(container, '4. Multi-line', notes);

  // 5. Wrap repeated setup into a tiny declarative helper
  add(container, '5. Wrapped as Field({ hint })',
    Field({ hint: 'Search...', imeAction: 'search', onSubmit: (text) => console.log('search: ' + text) }));

  console.log('input example ready');
});

/** Small wrapper built on EditText.
 * @param {{ hint?: string, imeAction?: ImeAction, onSubmit?: (value: string) => void }} [options] */
function Field({ hint = '', imeAction = 'done', onSubmit } = {}) {
  const field = styleField(new EditText());
  field.hint = hint;
  field.isMultiline = false;
  field.imeAction = imeAction;
  field.addEventListener('imeaction', (ev) => {
    ev.preventDefault();
    field.blur();
    onSubmit?.(field.text);
  });
  return field;
}

// ---- Page layout (follows window insets animations with a Hide keyboard bar) ----
/** @param {EditText} field */
function styleField(field) {
  const look = new GradientDrawable();
  look.color = '#f2f3f5';
  look.cornerRadius = 8;
  field.background = look;
  field.textSize = 17;
  Object.assign(field, { paddingStart: 12, paddingEnd: 12, paddingTop: 10, paddingBottom: 10 });
  field.layout = { width: 'matchParent' };
  return field;
}

/** @param {LinearLayout} container @param {string} title @param {...View} views */
function add(container, title, ...views) {
  const heading = new TextView();
  heading.text = title;
  heading.textSize = 17;
  heading.typeface = Typeface.create(null, { weight: 600 });
  heading.textColor = '#111827';
  heading.layout.margin = { bottom: 8 };
  const block = new LinearLayout();
  block.orientation = 'vertical';
  block.layout = { width: 'matchParent', margin: { top: 22 } };
  block.addView(heading);
  for (const view of views) block.addView(view);
  container.addView(block);
}

/** @param {string} text */
function caption(text) {
  const view = new TextView();
  view.text = text;
  view.textSize = 13;
  view.textColor = '#6b7280';
  view.layout.margin = { top: 6 };
  return view;
}

/** @param {Activity} activity */
function layoutPage(activity) {
  activity.softInputAdjust = 'resize';
  const column = new LinearLayout();
  column.orientation = 'vertical';
  Object.assign(column, { paddingStart: 20, paddingEnd: 20, paddingBottom: 24 });

  const scroller = new ScrollView();
  scroller.layout = { width: 'matchParent', height: 0, weight: 1 };
  scroller.contentView = column;

  const bar = new TextView();
  bar.text = 'Hide keyboard';
  bar.textSize = 16;
  bar.textColor = '#2563eb';
  bar.typeface = Typeface.create(null, { weight: 600 });
  bar.gravity = ['end'];
  bar.background = new ColorDrawable('#f2f3f5');
  Object.assign(bar, { paddingStart: 20, paddingEnd: 20, paddingTop: 14 });
  bar.layout = { width: 'matchParent' };

  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.addView(scroller);
  root.addView(bar);
  activity.contentView = root;
  bar.addEventListener('click', () => root.blur());

  /** @param {WindowInsets} insets */
  const place = (insets) => {
    root.paddingTop = insets.systemBars.top;
    const { systemBars: bars, displayCutout: cutout } = insets;
    root.paddingStart = root.paddingEnd = Math.max(bars.left, bars.right, cutout.left, cutout.right);
    bar.paddingBottom = 14 + Math.max(insets.ime.bottom, insets.systemBars.bottom);
  };

  let animating = false;
  activity.addEventListener('windowinsetsanimationprepare', () => { animating = true; });
  activity.addEventListener('windowinsetsanimationprogress', (ev) => {
    if (ev.windowInsets !== null) place(ev.windowInsets);
  });
  activity.addEventListener('windowinsetsanimationend', () => {
    animating = false;
    const insets = activity.windowInsets;
    if (insets !== null) place(insets);
    const active = findFocused(column);
    if (active === null) return;
    let box = active;
    while (box.parent !== null && box.parent !== column) box = box.parent;
    scroller.scrollToDescendant(box);
  });
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets !== null && !animating) place(insets);
  });
  return column;
}

/** @param {View} view @returns {View | null} */
function findFocused(view) {
  if (view instanceof EditText && view.isFocused === true) return view;
  if (!(view instanceof ViewGroup)) return null;
  for (const child of view.children) {
    const found = findFocused(child);
    if (found !== null) return found;
  }
  return null;
}
