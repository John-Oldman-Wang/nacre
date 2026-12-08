/// <reference types="@nacrejs/types/android" />
//
// Images on Android: a picture from assets/, a picture from the network, how an ImageView fits an
// image (scaleType) and clips it, backgrounds (corners, border, gradient, shadow) and an animated GIF.

const PHOTO_URL = 'https://picsum.photos/id/1015/600/400';
const BROKEN_URL = 'https://photos.invalid/1015.jpg';   // .invalid never resolves: shows the error state

/** @param {string} value @param {number} size @param {string} color @param {number} [weight] */
function text(value, size, color, weight = 400) {
  const view = new TextView();
  view.text = value;
  view.textSize = size;
  view.textColor = color;
  view.typeface = Typeface.create(null, { weight });
  return view;
}
/** A shape filled with one color, with rounded corners. @param {string} color @param {number} radius */
function rounded(color, radius) {
  const shape = new GradientDrawable();
  shape.color = color;
  shape.cornerRadius = radius;
  return shape;
}
/** A row of buttons: TextViews with a background. @param {Record<string, () => void>} actions */
function buttons(actions) {
  const row = new LinearLayout();
  for (const [label, onTap] of Object.entries(actions)) {
    const button = text(label, 14, '#1e40af', 500);
    button.gravity = ['centerHorizontal', 'centerVertical'];
    button.background = rounded('#dbeafe', 20);
    button.layout = { width: 0, height: 40, weight: 1, margin: { start: 4, end: 4 } };
    button.addEventListener('click', onTap);
    row.addView(button);
  }
  return row;
}

// The page is built once and reused by every activity: a ScrollView holding one vertical column
const column = new LinearLayout();
column.orientation = 'vertical';
column.paddingStart = 20;
column.paddingEnd = 20;
column.paddingBottom = 32;
column.clipToPadding = false;   // let the card's shadow reach into the padding
const scroller = new ScrollView();
scroller.contentView = column;
/** A section: title, note, then views. @param {string} title @param {string} note @param {View[]} views */
function section(title, note, views) {
  const heading = text(title, 22, '#111827', 700);
  for (const view of [heading, text(note, 14, '#6b7280'), ...views]) {
    view.layout.margin = { top: view === heading ? 28 : 8 };
    column.addView(view);
  }
}

// ---- 1. A picture bundled with the app: decoded in the background, by its path in assets/ ----
const localView = new ImageView();
localView.adjustViewBounds = true;   // the height follows the photo's aspect ratio
section('Local image', "AImageDecoder.decodeDrawable('photo.png') decodes assets/photo.png.", [localView]);

// ---- 2. A picture from the network: fetch → Blob → AImageDecoder ----
const netView = new ImageView();
netView.layout.height = 220;
netView.scaleType = 'centerCrop';
netView.background = new ColorDrawable('#f3f4f6');   // the placeholder until the image arrives
const netStatus = text('', 13, '#6b7280');
/** @param {string} url */
async function load(url) {
  netView.drawable = null;
  netStatus.text = 'Loading ' + url;
  netStatus.textColor = '#6b7280';
  try {
    const res = await fetch(url);
    const bitmap = await AImageDecoder.decodeBitmap(await res.blob());
    netView.drawable = new BitmapDrawable(bitmap);
    netStatus.text = `Loaded: ${bitmap.width} × ${bitmap.height} px`;
  } catch (err) {
    netStatus.text = 'Failed: ' + (err instanceof Error ? `${err.name}: ${err.message}` : String(err));
    netStatus.textColor = '#dc2626';
  }
}
section('Network image', 'fetch() downloads the bytes; AImageDecoder.decodeBitmap() decodes the Blob.',
  [netView, netStatus, buttons({ Reload: () => load(PHOTO_URL), 'Try a broken URL': () => load(BROKEN_URL) })]);
load(PHOTO_URL);

// ---- 3. scaleType: how an image is fitted into a view of another shape ----
const box = new ImageView();
box.layout.height = 150;
box.background = rounded('#e5e7eb', 32);
box.clipToOutline = true;   // clip the image to the outline: the rounded background
section('Scale modes', 'The photo in a gray box: scaleType fits it in, clipToOutline rounds the corners.', [
  box,
  buttons({
    Fit: () => { box.scaleType = 'fitCenter'; },
    Crop: () => { box.scaleType = 'centerCrop'; },
    Stretch: () => { box.scaleType = 'fitXY'; },
    Center: () => { box.scaleType = 'center'; },
  }),
  buttons({ 'Clip on / off': () => { box.clipToOutline = !box.clipToOutline; } }),
]);

// ---- 4. Backgrounds: a GradientDrawable draws corners, a border and a gradient; elevation a shadow ----
const cardBackground = new GradientDrawable();
cardBackground.colors = ['#5856d6', '#ff2d55', '#ff9500'];
cardBackground.cornerRadius = 24;
cardBackground.strokeWidth = 3;
cardBackground.strokeColor = '#ffffff';
const card = new FrameLayout();
card.layout.height = 190;
card.background = cardBackground;
card.elevation = 12;   // the shadow takes the shape of the outline: the rounded background
const inner = new ImageView();
inner.scaleType = 'centerCrop';
inner.background = rounded('#00000000', 10);   // transparent: only there for its rounded outline
inner.clipToOutline = true;
inner.layout.margin = 14;
card.addView(inner);
section('Corners, border, gradient, shadow', 'GradientDrawable: cornerRadius, stroke, colors. View: elevation.', [card]);

// One decoded drawable can be shown by several views at once
AImageDecoder.decodeDrawable('photo.png').then((photo) => {
  for (const view of [localView, box, inner]) view.drawable = photo;
}, (err) => console.log('photo.png was not decoded: ' + err));

// ---- 5. An animated GIF: decodeDrawable() gives an AnimatedImageDrawable ----
const gifView = new ImageView();
gifView.layout = { width: 96, height: 96 };
AImageDecoder.decodeDrawable('spinner.gif').then((gif) => {
  gifView.drawable = gif;
  if (gif instanceof AnimatedImageDrawable) gif.start();   // an animated image plays only once started
}, (err) => console.log('spinner.gif was not decoded: ' + err));
section('Animated image', "decodeDrawable('spinner.gif') gives an AnimatedImageDrawable; start() plays it.", [gifView]);

application.addEventListener('activitycreate', (e) => {
  e.activity.contentView = scroller;
  // The page fills the window, under the system bars: pad the scroll view, which clips to its padding
  e.activity.addEventListener('windowinsetschange', () => {
    const insets = e.activity.windowInsets;
    if (insets === null) return;
    const { systemBars: bars, displayCutout: cutout } = insets;
    const side = Math.max(bars.left, bars.right, cutout.left, cutout.right);
    scroller.paddingTop = Math.max(bars.top, cutout.top);
    scroller.paddingBottom = bars.bottom;
    scroller.paddingStart = side;
    scroller.paddingEnd = side;
  });
});
application.addEventListener('activitycreate', () => console.log('image example ready'), { once: true });
