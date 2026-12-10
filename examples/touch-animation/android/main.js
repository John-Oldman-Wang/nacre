/// <reference types="@nacrejs/types/android" />
// Touch and animation on Android: ripple tap, drag/pinch with spring return, view.animate() + ValueAnimator, rAF.

application.addEventListener('activitycreate', ({ activity }) => {
  const container = layoutPage(activity);

  // 1. Tap: RippleDrawable draws pressed feedback; click counts taps
  const button = new TextView();
  button.text = 'Tap me';
  button.textColor = '#ffffff';
  button.gravity = ['centerHorizontal', 'centerVertical'];
  const ripple = new RippleDrawable('#ffffff66');
  ripple.content = rounded('#3366cc', 14);
  button.background = ripple;
  button.layout = { width: 220, height: 56, gravity: ['centerHorizontal', 'centerVertical'] };
  section(container, '1. Tap', 96).addView(button);
  let taps = 0;
  button.addEventListener('click', () => {
    taps += 1;
    button.text = `Tapped ${taps} ${taps === 1 ? 'time' : 'times'}`;
    console.log(`tapped ${taps} times`);
  });

  // 2. Drag & pinch gestures with a spring-like return on release
  const stage = section(container, '2. Drag and pinch anywhere in the box', 260);
  stage.disallowsParentIntercept = true;
  const card = new View();
  card.background = rounded('#5856d6', 20);
  card.layout = { width: 120, height: 120, gravity: ['centerHorizontal', 'centerVertical'] };
  stage.addView(card);
  const drag = new GestureDetector();
  drag.isLongpressEnabled = false;
  drag.addEventListener('pan', (ev) => {
    card.translationX += ev.deltaX;
    card.translationY += ev.deltaY;
  });
  drag.view = stage;
  const pinch = new ScaleGestureDetector();
  pinch.addEventListener('scale', (ev) => {
    card.scaleX = Math.min(2.5, Math.max(0.5, card.scaleX * ev.scaleFactor));
    card.scaleY = card.scaleX;
  });
  pinch.view = stage;
  let settle = new AbortController();
  stage.addEventListener('touchstart', () => settle.abort());
  stage.addEventListener('touchend', (ev) => {
    if (ev.pointers.length > 1) return;
    settle = new AbortController();
    card.animate({ translationX: 0, translationY: 0 },
                 { duration: 500, interpolator: new OvershootInterpolator(), signal: settle.signal });
  });

  // 3. Property animation: view.animate() + ValueAnimator for color
  const propArea = section(container, '3. Tap to animate the box', 120);
  const boxColor = rounded('#30b0c7', 0);
  const box = new View();
  box.background = boxColor;
  box.layout = { width: 56, height: 56, gravity: ['centerHorizontal', 'centerVertical'] };
  box.translationX = -100;
  propArea.addView(box);
  const ease = new PathInterpolator({ x1: 0.4, y1: 0, x2: 0.2, y2: 1 });
  const tint = new ValueAnimator({ values: ['#30b0c7', '#ff2d55'], duration: 600, interpolator: ease });
  tint.addEventListener('update', () => {
    if (typeof tint.animatedValue === 'string') boxColor.color = tint.animatedValue;
  });
  let moved = false;
  propArea.addEventListener('click', async () => {
    moved = !moved;
    if (moved) tint.start();
    else tint.reverse();
    const finished = await box.animate({
      translationX: moved ? 100 : -100, scaleX: moved ? 1.6 : 1, scaleY: moved ? 1.6 : 1, alpha: moved ? 0.5 : 1,
    }, { duration: 600, interpolator: ease });
    console.log('property animation ' + (finished ? 'finished' : 'interrupted'));
  });

  // 4. Per-frame animation: requestAnimationFrame runs before each frame
  const frameArea = section(container, '4. Per-frame loop (tap to stop or start)', 190);
  const fpsText = new TextView();
  fpsText.layout = { gravity: ['centerHorizontal', 'centerVertical'] };
  frameArea.addView(fpsText);
  const dot = new View();
  dot.background = rounded('#34c759', 11);
  dot.layout = { width: 22, height: 22, gravity: ['centerHorizontal', 'centerVertical'] };
  frameArea.addView(dot);
  let handle = 0, last = 0;
  /** @param {number} time */
  const frame = (time) => {
    const angle = time / 1000 * Math.PI;
    dot.translationX = Math.cos(angle) * 70;
    dot.translationY = Math.sin(angle) * 70;
    if (time - last < 1000) fpsText.text = Math.round(1000 / (time - last)) + ' fps';
    last = time;
    handle = requestAnimationFrame(frame);
  };
  const stop = () => {
    cancelAnimationFrame(handle);
    handle = 0;
    fpsText.text = 'stopped';
  };
  frameArea.addEventListener('click', () => {
    if (handle === 0) handle = requestAnimationFrame(frame);
    else stop();
  });
  activity.addEventListener('stop', stop);
  handle = requestAnimationFrame(frame);

  console.log('touch-animation example ready');
});

// ---- Page layout & helpers ----
/** @param {LinearLayout} container @param {string} title @param {number} height */
function section(container, title, height) {
  const heading = new TextView();
  heading.text = title;
  heading.textSize = 17;
  heading.typeface = Typeface.create(null, { weight: 700 });
  heading.layout.margin = { top: 22, bottom: 10 };
  const area = new FrameLayout();
  area.background = rounded('#f1f3f8', 16);
  area.layout = { width: 'matchParent', height };
  container.addView(heading);
  container.addView(area);
  return area;
}

/** @param {string} color @param {number} radius */
function rounded(color, radius) {
  const drawable = new GradientDrawable();
  drawable.color = color;
  drawable.cornerRadius = radius;
  return drawable;
}

/** @param {Activity} activity */
function layoutPage(activity) {
  const column = new LinearLayout();
  column.orientation = 'vertical';
  const scroller = new ScrollView();
  scroller.contentView = column;
  activity.contentView = scroller;

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    const bars = insets.systemBars;
    const side = 16 + Math.max(bars.left, bars.right, insets.displayCutout.left, insets.displayCutout.right);
    column.paddingStart = side;
    column.paddingEnd = side;
    column.paddingTop = bars.top + 8;
    column.paddingBottom = bars.bottom + 32;
  });
  return column;
}
