/// <reference types="@nacrejs/types" />
//
// Text input and the keyboard: a single-line field, a digits-only field filtered with beforeinput,
// Return moving on or dismissing the keyboard, a multi-line field. A bar pinned to the keyboard
// layout guide rides on the keyboard while the page shrinks above it, keeping the edited field visible.

const MAX_DIGITS = 6;

application.addEventListener('sceneconnect', (e) => {
  const win = new UIWindow(e.scene);
  const page = new UIViewController();
  const root = page.view;
  root.backgroundColor = 'systemGroupedBackground';
  win.rootViewController = page;
  win.makeKeyAndVisible();

  /** @param {string} text @param {number} size @param {UIFontWeight} weight @param {string} color */
  const label = (text, size, weight, color) => {
    const view = new UILabel();
    view.text = text;
    view.font = UIFont.systemFontOfSize(size, { weight });
    view.textColor = color;
    view.numberOfLines = 0;
    return view;
  };
  // The page: a scroll view holding a column of sections. Dragging it down onto the keyboard pulls
  // the keyboard away with the finger
  const scroller = new UIScrollView();
  scroller.keyboardDismissMode = 'interactive';
  const column = new UIStackView([label('Text input', 28, 'bold', 'label')]);
  column.axis = 'vertical';
  column.spacing = 28;
  scroller.addSubview(column);

  // A titled section: heading, control, caption. Returns the caption
  /** @param {string} title @param {UIView} control @param {string} note */
  const section = (title, control, note) => {
    const caption = label(note, 14, 'regular', 'secondaryLabel');
    const box = new UIStackView([label(title, 20, 'semibold', 'label'), control, caption]);
    box.axis = 'vertical';
    box.spacing = 8;
    column.addArrangedSubview(box);
    return caption;
  };
  /** @param {string} placeholder @param {UIReturnKeyType} returnKey */
  const textField = (placeholder, returnKey) => {
    const field = new UITextField();
    field.placeholder = placeholder;
    field.borderStyle = 'roundedRect';
    field.font = UIFont.systemFontOfSize(17);
    field.returnKeyType = returnKey;   // only the key's label; the 'return' listener decides what it does
    return field;
  };

  // 1. Single line; Return says Next
  const name = textField('Your name', 'next');
  section('Single line', name, 'Return says Next and moves on to the code.');

  // 2. beforeinput asks before each change; preventDefault() rejects it, so the character never shows
  const code = textField('Code', 'next');
  code.keyboardType = 'numbersAndPunctuation';   // digits, plus punctuation to try the filter on
  const codeHint = section('Digits only', code, `0 / ${MAX_DIGITS} digits`);
  code.addEventListener('beforeinput', (ev) => {
    const { range, replacementString: data } = ev;
    const next = code.text.slice(0, range.location) + data + code.text.slice(range.location + range.length);
    const problem = /[^0-9]/.test(data) ? `"${data}" is not a digit`
      : next.length > MAX_DIGITS ? `At most ${MAX_DIGITS} digits` : null;
    if (problem === null) return;
    ev.preventDefault();
    codeHint.text = problem;
    codeHint.textColor = 'systemRed';
    console.log('rejected: ' + problem);
  });
  code.addEventListener('input', () => {
    codeHint.text = `${code.text.length} / ${MAX_DIGITS} digits`;
    codeHint.textColor = 'secondaryLabel';
  });

  // 3. Return says Done: dismiss the keyboard and submit
  const email = textField('you@example.com', 'done');
  email.keyboardType = 'emailAddress';
  email.autocapitalizationType = 'none';
  section('Return key: Done', email, 'Return says Done, dismisses the keyboard and submits.');

  name.addEventListener('return', () => code.becomeFirstResponder());
  code.addEventListener('return', () => email.becomeFirstResponder());
  email.addEventListener('return', () => {
    email.resignFirstResponder();
    console.log(`submitted: ${name.text}, code ${code.text}, ${email.text}`);
  });

  // 4. Multi-line: Return inserts a line break, so the keyboard has to go away another way
  const notes = new UITextView();
  notes.font = UIFont.systemFontOfSize(17);
  notes.backgroundColor = 'secondarySystemGroupedBackground';
  notes.layer.cornerRadius = 8;
  notes.heightAnchor.constraintEqualToConstant(120).isActive = true;
  const notesHint = section('Multi-line: Return starts a new line', notes, '0 characters');
  notes.addEventListener('input', () => {
    notesHint.text = `${notes.text.length} characters`;
  });

  // The bar under the page: a button that dismisses the keyboard, whichever field is editing
  const bar = UIButton.buttonWithType('system');
  bar.setTitle('Hide keyboard', { forState: ['normal'] });
  bar.backgroundColor = 'secondarySystemGroupedBackground';
  bar.layer.cornerRadius = 12;
  bar.addEventListener('click', () => root.endEditing(true));

  // Keep the whole section of the field being edited in view
  const reveal = () => {
    const box = [name, code, email, notes].find((field) => field.isFirstResponder)?.superview;
    if (box == null) return;
    root.layoutIfNeeded();   // measure the page at its current height
    scroller.scrollRectToVisible(box.convertRect(box.bounds, { toView: scroller }), { animated: true });
  };
  for (const field of [name, code, email]) field.addEventListener('focus', reveal);
  notes.addEventListener('focus', reveal);
  // Dispatched inside the keyboard's animation: what changes here moves along with the keyboard
  e.scene.screen.addEventListener('keyboardshow', reveal);

  for (const v of [scroller, column, bar]) v.translatesAutoresizingMaskIntoConstraints = false;
  root.addSubview(scroller);
  root.addSubview(bar);
  const safe = root.safeAreaLayoutGuide;
  const content = scroller.contentLayoutGuide;
  NSLayoutConstraint.activateConstraints([
    scroller.topAnchor.constraintEqualToAnchor(root.topAnchor),
    scroller.leadingAnchor.constraintEqualToAnchor(safe.leadingAnchor),
    scroller.trailingAnchor.constraintEqualToAnchor(safe.trailingAnchor),
    scroller.bottomAnchor.constraintEqualToAnchor(bar.topAnchor, { constant: -8 }),
    column.topAnchor.constraintEqualToAnchor(content.topAnchor, { constant: 24 }),
    column.bottomAnchor.constraintEqualToAnchor(content.bottomAnchor, { constant: -24 }),
    column.leadingAnchor.constraintEqualToAnchor(content.leadingAnchor, { constant: 20 }),
    column.trailingAnchor.constraintEqualToAnchor(content.trailingAnchor, { constant: -20 }),
    column.widthAnchor.constraintEqualToAnchor(scroller.frameLayoutGuide.widthAnchor, { constant: -40 }),
    // The bar sits on the keyboard layout guide: the keyboard's area (hidden: the safe area's bottom)
    bar.leadingAnchor.constraintEqualToAnchor(safe.leadingAnchor, { constant: 12 }),
    bar.trailingAnchor.constraintEqualToAnchor(safe.trailingAnchor, { constant: -12 }),
    bar.heightAnchor.constraintEqualToConstant(48),
    bar.bottomAnchor.constraintEqualToAnchor(root.keyboardLayoutGuide.topAnchor, { constant: -8 }),
  ]);

  console.log('input example ready');
});
