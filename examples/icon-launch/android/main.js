/// <reference types="@nacrejs/types/android" />
// Custom adaptive icon and launch screen on Android: icon-foreground.png, icon-monochrome.png,
// iconBackground, launch.png and launchScreen.

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const container = layoutPage(activity);

  add(container, 'Adaptive icon (432×432)',
    'Artwork sits inside the center 264 px safe circle so any launcher mask keeps it intact.',
    row('icon-foreground.png', 'Foreground ring and dot layer'),
    row('iconBackground', '#1d4ed8 background color in nacre.config.json'),
    row('icon-monochrome.png', 'Single-color silhouette for Android 13+ themed icons'));

  add(container, 'Splash image (launch.png)',
    '1152×1152 transparent PNG; the center 768 px circle is shown on the splash screen.',
    row('Root file', 'launch.png sits next to nacre.config.json'));

  const modeLabel = Label('', 15, true, '#1d4ed8');
  const updateMode = () => {
    const night = activity.configuration.isNightModeActive;
    modeLabel.text = night ? 'Dark theme -> #101826' : 'Light theme -> #ffffff';
  };
  updateMode();
  activity.addEventListener('configurationchange', updateMode);
  add(container, 'Splash background (launchScreen)',
    'Toggle Dark theme and cold-relaunch to test both launchScreen colors.',
    modeLabel);

  console.log('icon-launch example ready');
});

// ---- Helpers & page layout ----
const BOLD = Typeface.create(null, { weight: 600 });

/** @param {string} text @param {number} size @param {boolean} bold @param {string} color */
function Label(text, size, bold = false, color = '#1b1f2a') {
  const view = new TextView();
  view.text = text;
  view.textSize = size;
  if (bold) view.typeface = BOLD;
  view.textColor = color;
  return view;
}

/** @param {string} name @param {string} detail */
function row(name, detail) {
  const box = new LinearLayout();
  box.orientation = 'vertical';
  box.layout = { width: 'matchParent', margin: { top: 8 } };
  box.addView(Label(name, 14, true, '#1b1f2a'));
  box.addView(Label(detail, 13, false, '#6b7280'));
  return box;
}

/** @param {string} color @param {number} radius */
function rounded(color, radius) {
  const shape = new GradientDrawable();
  shape.color = color;
  shape.cornerRadius = radius;
  return shape;
}

/** @param {LinearLayout} container @param {string} title @param {string} hint @param {...View} views */
function add(container, title, hint, ...views) {
  const heading = Label(title, 16, true, '#1b1f2a');
  heading.layout = { margin: { bottom: 6 } };
  container.addView(heading);

  const card = new LinearLayout();
  card.orientation = 'vertical';
  card.background = rounded('#ffffff', 12);
  Object.assign(card, { paddingStart: 14, paddingEnd: 14, paddingTop: 12, paddingBottom: 12 });
  card.layout = { width: 'matchParent', margin: { bottom: 16 } };
  const caption = Label(hint, 13, false, '#6b7280');
  card.addView(caption);
  for (const view of views) {
    if (!view.layout.margin) view.layout = { ...view.layout, margin: { top: 8 } };
    card.addView(view);
  }
  container.addView(card);
}

/** @param {Activity} activity */
function layoutPage(activity) {
  const scroller = new ScrollView();
  scroller.background = new ColorDrawable('#f2f2f7');
  const container = new LinearLayout();
  container.orientation = 'vertical';
  scroller.contentView = container;
  activity.contentView = scroller;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    const bars = insets.systemBars;
    const cutout = insets.displayCutout;
    const side = Math.max(bars.left, bars.right, cutout.left, cutout.right) + 16;
    container.paddingStart = side;
    container.paddingEnd = side;
    container.paddingTop = Math.max(bars.top, cutout.top) + 16;
    container.paddingBottom = Math.max(bars.bottom, insets.ime.bottom) + 24;
  });
  return container;
}
