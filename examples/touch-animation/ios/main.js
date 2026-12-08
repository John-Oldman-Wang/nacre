/// <reference types="@nacrejs/types" />
// Touch and animation on iOS: a button with a pressed look, a card you drag and pinch (gesture
// recognizers) that springs back, a property animation and a per-frame CADisplayLink. Units: pt, s.

application.addEventListener('sceneconnect', (e) => {
  const win = new UIWindow(e.scene);
  const page = new UIViewController();
  page.view.backgroundColor = 'systemBackground';
  win.rootViewController = page;
  win.makeKeyAndVisible();

  // A scroll view holding one vertical stack of sections; iOS insets it clear of the notch and home bar
  const scroller = new UIScrollView();
  const column = new UIStackView();
  column.axis = 'vertical';
  column.spacing = 10;
  for (const view of [scroller, column]) view.translatesAutoresizingMaskIntoConstraints = false;
  page.view.addSubview(scroller);
  scroller.addSubview(column);
  const content = scroller.contentLayoutGuide;   // the scrollable area: as big as the column
  NSLayoutConstraint.activateConstraints([
    scroller.topAnchor.constraintEqualToAnchor(page.view.topAnchor),
    scroller.bottomAnchor.constraintEqualToAnchor(page.view.bottomAnchor),
    scroller.leadingAnchor.constraintEqualToAnchor(page.view.leadingAnchor),
    scroller.trailingAnchor.constraintEqualToAnchor(page.view.trailingAnchor),
    column.topAnchor.constraintEqualToAnchor(content.topAnchor, { constant: 16 }),
    column.bottomAnchor.constraintEqualToAnchor(content.bottomAnchor, { constant: -32 }),
    column.leadingAnchor.constraintEqualToAnchor(content.leadingAnchor, { constant: 16 }),
    column.trailingAnchor.constraintEqualToAnchor(content.trailingAnchor, { constant: -16 }),
    column.widthAnchor.constraintEqualToAnchor(scroller.frameLayoutGuide.widthAnchor, { constant: -32 }),
  ]);

  // ---- Tap: a system button dims its title while pressed, with no extra code ----
  const button = center(UIButton.buttonWithType('system'), section('Tap', 96), 220, 56);
  button.setTitle('Tap me', { forState: ['normal'] });
  button.setTitleColor('white', { forState: ['normal'] });
  button.backgroundColor = 'systemBlue';
  let taps = 0;
  button.addEventListener('click', () => {
    taps += 1;
    button.setTitle('Tapped ' + taps + (taps === 1 ? ' time' : ' times'), { forState: ['normal'] });
    console.log('tapped ' + taps + ' times');
  });

  // ---- Drag and pinch: recognizers on the box (which never moves) move and scale the card ----
  const stage = section('Drag and pinch anywhere in the box', 280);
  const card = center(new UIView(), stage, 120, 120);
  card.backgroundColor = 'systemIndigo';
  card.layer.cornerRadius = 20;
  let offset = new CGPoint(0, 0), scale = 1, pinchStart = 1;
  // A transform moves and scales the card without disturbing Auto Layout: scale, then move
  const move = (to = offset) => {
    offset = to;
    card.transform = CGAffineTransform.scale(scale).concat(CGAffineTransform.translation(to.x, to.y));
  };
  const drag = new UIPanGestureRecognizer();
  drag.addEventListener('changed', (ev) => move(ev.translation));   // finger travel since it began
  // On release, a spring animation back to the middle: damping below 1 overshoots, then settles
  drag.addEventListener('ended', () => UIView.animateWithDuration(0.7, {
    usingSpringWithDamping: 0.5, initialSpringVelocity: 0, animations: () => move(new CGPoint(0, 0)),
  }));
  const pinch = new UIPinchGestureRecognizer();
  pinch.addEventListener('began', () => { pinchStart = scale; });
  pinch.addEventListener('changed', (ev) => {
    // ev.scale: the finger distance as a multiple of the distance when the gesture began
    scale = Math.min(2.5, Math.max(0.5, pinchStart * ev.scale));
    move();
  });
  pinch.recognizesSimultaneouslyWith = [drag];   // move and scale in the same two-finger gesture
  stage.addGestureRecognizer(drag);
  stage.addGestureRecognizer(pinch);

  // ---- Property animation: UIView.animateWithDuration with an easing curve ----
  const propArea = section('Tap to animate the box', 120);
  const box = center(new UIView(), propArea, 56, 56);
  box.backgroundColor = 'systemTeal';
  box.transform = CGAffineTransform.translation(-100, 0);
  let moved = false;
  const propTap = new UITapGestureRecognizer();
  propTap.addEventListener('ended', async () => {
    moved = !moved;
    const finished = await UIView.animateWithDuration(0.6, {
      options: ['curveEaseInOut', 'beginFromCurrentState'],
      animations() {   // set the end values; UIKit animates from what is on screen now
        box.transform = moved ? CGAffineTransform.scale(1.6).concat(CGAffineTransform.translation(100, 0))
                              : CGAffineTransform.translation(-100, 0);
        box.alpha = moved ? 0.5 : 1;
        box.backgroundColor = moved ? 'systemPink' : 'systemTeal';
      },
    });
    console.log('property animation ' + (finished ? 'finished' : 'interrupted'));
  });
  propArea.addGestureRecognizer(propTap);

  // ---- Per-frame animation: CADisplayLink calls JS once per screen refresh ----
  const frameArea = section('Per-frame loop (tap to stop or start)', 190);
  const fpsText = center(new UILabel(), frameArea, 80, 24);
  fpsText.textAlignment = 'center';
  const dot = center(new UIView(), frameArea, 22, 22);
  dot.backgroundColor = 'systemGreen';
  dot.layer.cornerRadius = 11;
  const link = new CADisplayLink();
  let last = 0;
  link.addEventListener('tick', (ev) => {
    if (link.isPaused) return;   // a tick queued just before pausing can still arrive
    const now = ev.frame.timestamp;   // seconds
    const angle = now * Math.PI;   // half a turn per second, from the time, not a frame count
    dot.transform = CGAffineTransform.translation(Math.cos(angle) * 70, Math.sin(angle) * 70);
    if (last > 0) fpsText.text = Math.round(1 / (now - last)) + ' fps';
    last = now;
  });
  link.addToRunLoop(NSRunLoop.mainRunLoop, { forMode: 'common' });   // keeps ticking while scrolling
  const frameTap = new UITapGestureRecognizer();
  frameTap.addEventListener('ended', () => {
    link.isPaused = !link.isPaused;
    last = 0;
    fpsText.text = link.isPaused ? 'stopped' : '';
  });
  frameArea.addGestureRecognizer(frameTap);

  console.log('touch-animation example ready');

  /** Adds a title and a rounded content area `height` pt tall to the column; returns the area. */
  function section(/** @type {string} */ title, /** @type {number} */ height) {
    const heading = new UILabel();
    heading.text = title;
    heading.font = UIFont.preferredFontForTextStyle('headline');
    const area = new UIView();
    area.backgroundColor = 'secondarySystemBackground';
    area.layer.cornerRadius = 16;
    area.clipsToBounds = true;
    area.heightAnchor.constraintEqualToConstant(height).isActive = true;
    column.addArrangedSubview(heading);
    column.addArrangedSubview(area);
    column.setCustomSpacing(28, { afterView: area });
    return area;
  }
});

/** Adds `child` centered in `parent` with Auto Layout, `width` × `height` pt; returns `child`.
 * @template {UIView} T @param {T} child @param {UIView} parent @param {number} width @param {number} height */
function center(child, parent, width, height) {
  child.translatesAutoresizingMaskIntoConstraints = false;
  parent.addSubview(child);
  child.centerXAnchor.constraintEqualToAnchor(parent.centerXAnchor).isActive = true;
  child.centerYAnchor.constraintEqualToAnchor(parent.centerYAnchor).isActive = true;
  child.widthAnchor.constraintEqualToConstant(width).isActive = true;
  child.heightAnchor.constraintEqualToConstant(height).isActive = true;
  return child;
}
