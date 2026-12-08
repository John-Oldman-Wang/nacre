/// <reference types="@nacrejs/types/android" />
// Touch and animation on Android: a ripple that counts taps, a card you drag and pinch (gesture
// detectors) that springs back, view.animate() plus a ValueAnimator for color, and a per-frame
// requestAnimationFrame loop. Lengths are in dp, durations in ms.

application.addEventListener('activitycreate', ({ activity }) => {
  // One scrolling column of sections; the insets listener keeps it clear of the system bars
  const scroller = new ScrollView();
  const column = new LinearLayout();
  column.orientation = 'vertical';
  scroller.contentView = column;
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

  // ---- Tap: a RippleDrawable draws the pressed look; click counts the taps ----
  const button = new TextView();
  button.text = 'Tap me';
  button.textColor = '#ffffff';
  button.gravity = ['centerHorizontal', 'centerVertical'];
  const ripple = new RippleDrawable('#ffffff66');   // the ripple's color, drawn over `content`
  ripple.content = rounded('#3366cc', 14);
  button.background = ripple;
  button.layout = { width: 220, height: 56, gravity: ['centerHorizontal', 'centerVertical'] };
  section('Tap', 96).addView(button);
  let taps = 0;
  button.addEventListener('click', () => {
    taps += 1;
    button.text = 'Tapped ' + taps + (taps === 1 ? ' time' : ' times');
    console.log('tapped ' + taps + ' times');
  });

  // ---- Drag and pinch: detectors on the box (which never moves) move and scale the card ----
  const stage = section('Drag and pinch anywhere in the box', 280);
  stage.disallowsParentIntercept = true;   // keep the scroll view from taking the drag over
  const card = new View();
  card.background = rounded('#5856d6', 20);
  card.layout = { width: 120, height: 120, gravity: ['centerHorizontal', 'centerVertical'] };
  stage.addView(card);
  const drag = new GestureDetector();
  drag.isLongpressEnabled = false;   // otherwise holding still for a moment ends the drag
  drag.addEventListener('pan', (ev) => {   // deltaX / deltaY: finger travel since the previous pan
    card.translationX += ev.deltaX;
    card.translationY += ev.deltaY;
  });
  drag.view = stage;
  const pinch = new ScaleGestureDetector();
  pinch.addEventListener('scale', (ev) => {   // scaleFactor: the change since the previous event
    card.scaleX = Math.min(2.5, Math.max(0.5, card.scaleX * ev.scaleFactor));
    card.scaleY = card.scaleX;
  });
  pinch.view = stage;
  let settle = new AbortController();
  stage.addEventListener('touchstart', () => settle.abort());   // a new touch catches the card
  stage.addEventListener('touchend', (ev) => {
    if (ev.pointers.length > 1) return;   // another finger is still down
    settle = new AbortController();
    // A spring-like return: OvershootInterpolator runs past the middle and comes back
    card.animate({ translationX: 0, translationY: 0 },
                 { duration: 500, interpolator: new OvershootInterpolator(), signal: settle.signal });
  });

  // ---- Property animation: view.animate() with an easing curve, a ValueAnimator for the color ----
  const propArea = section('Tap to animate the box', 120);
  const boxColor = rounded('#30b0c7', 0);
  const box = new View();
  box.background = boxColor;
  box.layout = { width: 56, height: 56, gravity: ['centerHorizontal', 'centerVertical'] };
  box.translationX = -100;
  propArea.addView(box);
  const ease = new PathInterpolator({ x1: 0.4, y1: 0, x2: 0.2, y2: 1 });   // CSS cubic-bezier(.4, 0, .2, 1)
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

  // ---- Per-frame animation: requestAnimationFrame calls JS before each frame is drawn ----
  const frameArea = section('Per-frame loop (tap to stop or start)', 190);
  const fpsText = new TextView();
  fpsText.layout = { gravity: ['centerHorizontal', 'centerVertical'] };
  frameArea.addView(fpsText);
  const dot = new View();
  dot.background = rounded('#34c759', 11);
  dot.layout = { width: 22, height: 22, gravity: ['centerHorizontal', 'centerVertical'] };
  frameArea.addView(dot);
  let handle = 0, last = 0;   // handle is 0 while stopped
  /** @param {number} time this frame's time in ms, on the clock of performance.now() */
  const frame = (time) => {
    const angle = time / 1000 * Math.PI;   // half a turn per second, from the time, not a frame count
    dot.translationX = Math.cos(angle) * 70;
    dot.translationY = Math.sin(angle) * 70;
    if (time - last < 1000) fpsText.text = Math.round(1000 / (time - last)) + ' fps';
    last = time;
    handle = requestAnimationFrame(frame);   // ask again for the next frame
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
  activity.addEventListener('stop', stop);   // no frames while the activity is hidden
  handle = requestAnimationFrame(frame);

  activity.contentView = scroller;
  console.log('touch-animation example ready');

  /** Adds a bold title and a rounded box `height` dp tall to the column; returns the box. */
  function section(/** @type {string} */ title, /** @type {number} */ height) {
    const heading = new TextView();
    heading.text = title;
    heading.textSize = 18;
    heading.typeface = Typeface.create(null, { weight: 700 });
    heading.layout.margin = { top: 24, bottom: 10 };
    const area = new FrameLayout();
    area.background = rounded('#f1f3f8', 16);
    area.layout = { width: 'matchParent', height };
    column.addView(heading);
    column.addView(area);
    return area;
  }
});

/** A solid background with rounded corners (`radius` in dp). */
function rounded(/** @type {string} */ color, /** @type {number} */ radius) {
  const drawable = new GradientDrawable();
  drawable.color = color;
  drawable.cornerRadius = radius;
  return drawable;
}
