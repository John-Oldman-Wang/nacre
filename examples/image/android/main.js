/// <reference types="@nacrejs/types/android" />
// Images on Android: start simple with ImageView, add styling, fetch and GIF, then wrap them as Image().

application.addEventListener('activitycreate', (e) => {
  const container = layoutPage(e.activity);

  // 1. Simplest: decode a bundled image from assets/
  const local = new ImageView();
  local.adjustViewBounds = true;
  AImageDecoder.decodeDrawable('photo.png').then((photo) => { local.drawable = photo; });
  add(container, '1. Local image', local);

  // 2. Crop, rounded corners, border and elevation shadow
  const outline = new GradientDrawable();
  outline.color = '#ffffff';
  outline.cornerRadius = 16;
  outline.strokeWidth = 3;
  outline.strokeColor = '#2563eb';
  const card = new ImageView();
  card.scaleType = 'centerCrop';
  card.layout = { width: 'matchParent', height: 140 };
  card.background = outline;
  card.clipToOutline = true;
  card.elevation = 8;
  AImageDecoder.decodeDrawable('photo.png').then((photo) => { card.drawable = photo; });
  add(container, '2. Crop, corners, border & shadow', card);

  // 3. Network image: fetch -> Blob -> AImageDecoder.decodeBitmap()
  const remote = new ImageView();
  remote.scaleType = 'centerCrop';
  remote.layout = { width: 'matchParent', height: 160 };
  remote.background = new ColorDrawable('#f3f4f6');
  fetch('https://picsum.photos/id/1015/600/400')
    .then((res) => res.blob())
    .then((blob) => AImageDecoder.decodeBitmap(blob))
    .then((bitmap) => { remote.drawable = new BitmapDrawable(bitmap); });
  add(container, '3. Network image', remote);

  // 4. Animated GIF: AnimatedImageDrawable needs start() to play
  const gif = new ImageView();
  gif.layout = { width: 96, height: 96 };
  AImageDecoder.decodeDrawable('spinner.gif').then((drawable) => {
    gif.drawable = drawable;
    if (drawable instanceof AnimatedImageDrawable) drawable.start();
  });
  add(container, '4. Animated GIF', gif);

  // 5. Wrap the steps above into one tiny declarative helper
  add(container, '5. Wrapped as Image({ source })',
    Image({ source: 'https://picsum.photos/id/1015/600/400', height: 140, radius: 16 }));

  console.log('image example ready');
});

/** Small wrapper built on the primitives above.
 * @param {{ source: string, height?: number, scaleType?: ImageView['scaleType'], radius?: number }} options */
function Image({ source, height = 160, scaleType = 'centerCrop', radius = 0 }) {
  const view = new ImageView();
  view.scaleType = scaleType;
  view.layout = { width: 'matchParent', height };
  if (radius > 0) {
    const bg = new GradientDrawable();
    bg.color = '#f3f4f6';
    bg.cornerRadius = radius;
    view.background = bg;
    view.clipToOutline = true;
  }

  if (source.startsWith('http://') || source.startsWith('https://')) {
    if (view.background === null) view.background = new ColorDrawable('#f3f4f6');
    fetch(source)
      .then((res) => res.blob())
      .then((blob) => AImageDecoder.decodeBitmap(blob))
      .then((bitmap) => { view.drawable = new BitmapDrawable(bitmap); });
  } else {
    AImageDecoder.decodeDrawable(source).then((drawable) => {
      view.drawable = drawable;
      if (drawable instanceof AnimatedImageDrawable) drawable.start();
    });
  }
  return view;
}

// ---- Page layout ----
/** @param {LinearLayout} container @param {string} title @param {View} view */
function add(container, title, view) {
  const heading = new TextView();
  heading.text = title;
  heading.textSize = 16;
  heading.typeface = Typeface.create(null, { weight: 600 });
  heading.textColor = '#111827';
  heading.layout.margin = { bottom: 8 };
  const block = new LinearLayout();
  block.orientation = 'vertical';
  block.layout = { width: 'matchParent', margin: { bottom: 24 } };
  block.addView(heading);
  block.addView(view);
  container.addView(block);
}

/** @param {Activity} activity */
function layoutPage(activity) {
  const column = new LinearLayout();
  column.orientation = 'vertical';
  column.paddingStart = 20;
  column.paddingEnd = 20;
  column.paddingTop = 16;
  column.paddingBottom = 32;
  column.clipToPadding = false;

  const scroller = new ScrollView();
  scroller.background = new ColorDrawable('#ffffff');
  scroller.contentView = column;
  activity.contentView = scroller;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    const { systemBars: bars, displayCutout: cutout } = insets;
    const side = Math.max(bars.left, bars.right, cutout.left, cutout.right);
    scroller.paddingTop = Math.max(bars.top, cutout.top);
    scroller.paddingBottom = bars.bottom;
    scroller.paddingStart = side;
    scroller.paddingEnd = side;
  });
  return column;
}
