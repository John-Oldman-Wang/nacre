/// <reference types="@nacrejs/types" />
//
// Layout on iOS: Auto Layout constraints and stack views, on one page that scrolls.
//
// A constraint is an equation between two anchors (the edges, center lines or sizes of views),
// such as "box.centerX = stage.centerX" or "box.width = 96". UIStackView writes the constraints of
// a row or a column for you. A view placed with hand-written constraints must turn off
// translatesAutoresizingMaskIntoConstraints first. Lengths are in pt (points, not pixels).

/** @param {string} text @param {number} size @param {string} color */
function makeLabel(text, size, color) {
  const label = new UILabel();
  label.text = text;
  label.font = UIFont.systemFontOfSize(size, { weight: size >= 20 ? 'bold' : 'regular' });
  label.textColor = color;
  label.numberOfLines = 0;   // wrap onto as many lines as the width needs
  label.translatesAutoresizingMaskIntoConstraints = false;
  return label;
}

/** A box with a centered caption: a label with a background. @param {string} color @param {string} caption */
function makeBox(color, caption) {
  const box = makeLabel(caption, 14, 'white');
  box.textAlignment = 'center';
  box.backgroundColor = color;
  box.layer.cornerRadius = 8;
  box.clipsToBounds = true;   // otherwise a label draws its background with square corners
  return box;
}

application.addEventListener('sceneconnect', (e) => {
  const win = new UIWindow(e.scene);
  const page = new UIViewController();
  page.view.backgroundColor = 'systemBackground';
  win.rootViewController = page;

  // The page: a vertical stack view inside a scroll view; the scrollable area is as tall as the stack
  const scroller = new UIScrollView();
  scroller.translatesAutoresizingMaskIntoConstraints = false;
  page.view.addSubview(scroller);
  const column = new UIStackView();
  column.translatesAutoresizingMaskIntoConstraints = false;
  column.axis = 'vertical';
  column.spacing = 28;
  scroller.addSubview(column);
  const safe = page.view.safeAreaLayoutGuide;    // the part no status bar, notch or home indicator covers
  const content = scroller.contentLayoutGuide;   // the whole scrollable content
  const visible = scroller.frameLayoutGuide;     // the scroll view's own rectangle on screen
  NSLayoutConstraint.activateConstraints([
    // Top and bottom reach the screen edges, so the page scrolls under the status bar; the scroll
    // view pads its content by the safe area itself. The sides follow the safe area (landscape)
    scroller.topAnchor.constraintEqualToAnchor(page.view.topAnchor),
    scroller.bottomAnchor.constraintEqualToAnchor(page.view.bottomAnchor),
    scroller.leadingAnchor.constraintEqualToAnchor(safe.leadingAnchor),
    scroller.trailingAnchor.constraintEqualToAnchor(safe.trailingAnchor),
    column.topAnchor.constraintEqualToAnchor(content.topAnchor, { constant: 16 }),
    column.bottomAnchor.constraintEqualToAnchor(content.bottomAnchor, { constant: -32 }),
    column.leadingAnchor.constraintEqualToAnchor(content.leadingAnchor, { constant: 16 }),
    column.trailingAnchor.constraintEqualToAnchor(content.trailingAnchor, { constant: -16 }),
    column.widthAnchor.constraintEqualToAnchor(visible.widthAnchor, { constant: -32 }),   // no sideways scrolling
  ]);

  /** @param {string} title @param {string} note @param {UIView} body */
  function addSection(title, note, body) {
    const section = new UIStackView([makeLabel(title, 20, 'label'), makeLabel(note, 14, 'secondaryLabel'), body]);
    section.axis = 'vertical';
    section.spacing = 8;
    column.addArrangedSubview(section);
    return section;
  }

  column.addArrangedSubview(makeLabel('Layout', 34, 'label'));

  // 1. Centering: the box's center lines equal the stage's center lines
  const stage = new UIView();
  stage.backgroundColor = 'secondarySystemBackground';
  stage.layer.cornerRadius = 12;
  const centered = makeBox('systemBlue', 'centered');
  stage.addSubview(centered);
  NSLayoutConstraint.activateConstraints([
    stage.heightAnchor.constraintEqualToConstant(140),
    centered.centerXAnchor.constraintEqualToAnchor(stage.centerXAnchor),
    centered.centerYAnchor.constraintEqualToAnchor(stage.centerYAnchor),
    centered.widthAnchor.constraintEqualToConstant(120),
    centered.heightAnchor.constraintEqualToConstant(72),
  ]);
  addSection('Centering', 'centerX and centerY anchors: it stays in the middle whatever the stage size.', stage);

  // 2. A fixed size next to a box with no width: the row (a stack view) gives it whatever is left
  const fixed = makeBox('systemOrange', '96 × 64');
  fixed.widthAnchor.constraintEqualToConstant(96).isActive = true;
  fixed.heightAnchor.constraintEqualToConstant(64).isActive = true;
  const pair = new UIStackView([fixed, makeBox('systemTeal', 'the rest')]);
  pair.spacing = 12;
  addSection('Fixed size', '96 × 64 pt on any screen; the teal box takes what is left. Rotate the phone to see.', pair);

  // 3. Equal widths: a horizontal stack view that gives every item the same width
  const thirds = ['systemRed', 'systemGreen', 'systemPurple'].map((color, i) => makeBox(color, String(i + 1)));
  const row = new UIStackView(thirds);
  row.distribution = 'fillEqually';
  row.spacing = 8;
  row.heightAnchor.constraintEqualToConstant(64).isActive = true;
  const tapRow = new UITapGestureRecognizer();
  tapRow.addEventListener('ended', () => {
    const middle = thirds[1];
    UIView.animateWithDuration(0.3, { animations() { middle.isHidden = !middle.isHidden; row.layoutIfNeeded(); } });
    console.log(middle.isHidden ? 'two boxes share the row' : 'three boxes share the row');
  });
  row.addGestureRecognizer(tapRow);
  addSection('Equal widths', "distribution = 'fillEqually'. Tap the row to hide box 2; the others share its space.", row);

  // 4. Sized by content: no width or height anywhere; the text decides the bubble's size
  const short = 'Tap me';
  const long = 'Now I am too long for one line, so I wrap, and everything below me moves down.';
  const bubble = new UIView();
  bubble.backgroundColor = 'systemIndigo';
  bubble.layer.cornerRadius = 16;
  const bubbleText = makeLabel(short, 17, 'white');
  bubble.addSubview(bubbleText);
  NSLayoutConstraint.activateConstraints([
    // The bubble is its text plus 12 pt above and below and 16 pt at the sides
    bubbleText.topAnchor.constraintEqualToAnchor(bubble.topAnchor, { constant: 12 }),
    bubbleText.bottomAnchor.constraintEqualToAnchor(bubble.bottomAnchor, { constant: -12 }),
    bubbleText.leadingAnchor.constraintEqualToAnchor(bubble.leadingAnchor, { constant: 16 }),
    bubbleText.trailingAnchor.constraintEqualToAnchor(bubble.trailingAnchor, { constant: -16 }),
  ]);
  const tapBubble = new UITapGestureRecognizer();
  tapBubble.addEventListener('ended', () => {
    bubbleText.text = bubbleText.text === short ? long : short;
    UIView.animateWithDuration(0.3, { animations() { page.view.layoutIfNeeded(); } });
    console.log(`bubble is now ${Math.round(bubble.frame.width)} × ${Math.round(bubble.frame.height)} pt`);
  });
  bubble.addGestureRecognizer(tapBubble);
  // 'leading': items keep their own width (at most the column's) instead of stretching to it
  addSection('Sized by content', 'Only edges are constrained. Tap the bubble.', bubble).alignment = 'leading';

  // 5. The safe area as numbers. Constraints to safeAreaLayoutGuide follow it by themselves
  const insetsText = makeLabel('', 15, 'label');
  const showSafeArea = () => {
    const i = page.view.safeAreaInsets;
    const r = (/** @type {number} */ v) => Math.round(v * 10) / 10;
    insetsText.text = `top ${r(i.top)}, left ${r(i.left)}, bottom ${r(i.bottom)}, right ${r(i.right)} pt`;
  };
  page.addEventListener('appear', showSafeArea);
  scroller.addEventListener('adjustedcontentinsetchange', showSafeArea);   // after rotating, for example
  addSection('Safe area', 'What the status bar, notch and home indicator cover; the page starts below them.', insetsText);

  win.makeKeyAndVisible();
  console.log('layout example ready');
});
