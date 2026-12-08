/// <reference types="@nacrejs/types" />
//
// Text and typography with UILabel and UIFont: sizes and weights, the font families that ship with
// iOS, multi-line truncation (tap the paragraph to expand it), text shadows, line spacing, and
// attributed strings that mix styles and an inline icon in one label.
// Sizes are in pt (points), iOS's device-independent unit.

const PARAGRAPH = 'There is no DOM and no CSS here. A UILabel measures its own text, wraps it to the width its ' +
  'constraints give it and stops after numberOfLines lines, ending the last one with an ellipsis. Set ' +
  'numberOfLines to 0 and the label grows to show every line, pushing the sections below it down the page.';

application.addEventListener('sceneconnect', (e) => {
  const win = new UIWindow(e.scene);
  const page = new UIViewController();
  page.view.backgroundColor = 'systemBackground';
  win.rootViewController = page;
  win.makeKeyAndVisible();

  // A scroll view holding one vertical stack; every sample below is a row of the stack
  const scroller = new UIScrollView();
  const column = new UIStackView();
  column.axis = 'vertical';
  column.spacing = 10;
  for (const view of [scroller, column]) view.translatesAutoresizingMaskIntoConstraints = false;
  page.view.addSubview(scroller);
  scroller.addSubview(column);
  // The scroll view reaches under the status bar and home indicator; iOS insets its content for them
  const safe = page.view.safeAreaLayoutGuide;
  const content = scroller.contentLayoutGuide;
  NSLayoutConstraint.activateConstraints([
    scroller.topAnchor.constraintEqualToAnchor(page.view.topAnchor),
    scroller.bottomAnchor.constraintEqualToAnchor(page.view.bottomAnchor),
    scroller.leadingAnchor.constraintEqualToAnchor(safe.leadingAnchor),
    scroller.trailingAnchor.constraintEqualToAnchor(safe.trailingAnchor),
    column.topAnchor.constraintEqualToAnchor(content.topAnchor, { constant: 16 }),
    column.bottomAnchor.constraintEqualToAnchor(content.bottomAnchor, { constant: -32 }),
    column.leadingAnchor.constraintEqualToAnchor(content.leadingAnchor, { constant: 20 }),
    column.trailingAnchor.constraintEqualToAnchor(content.trailingAnchor, { constant: -20 }),
    column.widthAnchor.constraintEqualToAnchor(scroller.frameLayoutGuide.widthAnchor, { constant: -40 }),
  ]);

  /** Adds a label as the next row.
   * @param {string} text @param {UIFont} font @param {string} [color] @param {number} [lines] */
  function add(text, font, color = 'label', lines = 1) {
    const label = new UILabel();
    label.text = text;
    label.font = font;
    label.textColor = color;
    label.numberOfLines = lines;   // 0 means as many lines as the text needs
    column.addArrangedSubview(label);
    return label;
  }
  /** @param {string} title */
  function section(title) {
    const last = column.arrangedSubviews[column.arrangedSubviews.length - 1];
    if (last) column.setCustomSpacing(32, { afterView: last });
    add(title.toUpperCase(), UIFont.systemFontOfSize(13, { weight: 'semibold' }), 'secondaryLabel');
  }
  /** Labels ignore touches by default: turn them on and attach a tap recognizer.
   * @param {UIView} view @param {() => void} handler */
  function onTap(view, handler) {
    view.isUserInteractionEnabled = true;
    const tap = new UITapGestureRecognizer();
    tap.addEventListener('ended', handler);
    view.addGestureRecognizer(tap);
  }
  const font16 = UIFont.systemFontOfSize(16);

  section('Sizes and weights');
  /** @type {[number, UIFontWeight][]} */
  const ladder = [[12, 'light'], [15, 'regular'], [17, 'medium'], [20, 'semibold'], [24, 'bold'], [30, 'heavy'], [34, 'black']];
  for (const [size, weight] of ladder) add(`${size} pt ${weight}`, UIFont.systemFontOfSize(size, { weight }));

  section('Font families');
  add('System (San Francisco)', UIFont.systemFontOfSize(18));
  add('System italic', UIFont.italicSystemFontOfSize(18));
  add('Monospaced 0123456789', UIFont.monospacedSystemFontOfSize(18));
  // Fonts installed with iOS, by name; fontWithName returns null for a name the phone lacks
  for (const name of ['Georgia', 'Didot', 'AmericanTypewriter', 'SnellRoundhand']) {
    const font = UIFont.fontWithName(name, { size: 20 });
    if (font) add(`${font.familyName}: The quick brown fox`, font);
  }

  section('Truncation');
  const paragraph = add(PARAGRAPH, font16, 'label', 3);   // at most 3 lines; the last ends with an ellipsis
  const toggleHint = add('Tap the paragraph to expand', UIFont.systemFontOfSize(13), 'systemBlue');
  let expanded = false;
  const toggle = () => {
    expanded = !expanded;
    paragraph.numberOfLines = expanded ? 0 : 3;   // 0 means no limit; the rows below move down
    toggleHint.text = expanded ? 'Tap to collapse' : 'Tap the paragraph to expand';
    console.log(expanded ? 'paragraph expanded' : 'paragraph collapsed');
  };
  for (const view of [paragraph, toggleHint]) onTap(view, toggle);
  // One line each; lineBreakMode chooses where the ellipsis goes: head, middle, tail
  /** @type {NSLineBreakMode[]} */
  const modes = ['byTruncatingHead', 'byTruncatingMiddle', 'byTruncatingTail'];
  const sentence = 'START of a sentence that is much too long to fit on one line, and then its END';
  for (const mode of modes) add(sentence, font16).lineBreakMode = mode;

  section('Text shadow');
  const heavy = UIFont.systemFontOfSize(30, { weight: 'heavy' });
  // UILabel's own shadow: an offset copy with crisp edges and no blur
  const crisp = add('Crisp shadow', heavy, 'systemOrange');
  crisp.shadowColor = 'systemBrown';
  crisp.shadowOffset = new CGSize(2, 2);
  // A blurred shadow is an NSShadow in an attributed string
  const soft = new NSShadow();
  soft.shadowColor = 'rgba(0, 0, 0, 0.45)';
  soft.shadowOffset = new CGSize(0, 3);   // pt; positive height is downward
  soft.shadowBlurRadius = 4;
  add('', heavy).attributedText = new NSAttributedString('Soft shadow', { font: heavy, foregroundColor: 'label', shadow: soft });

  section('Line spacing');
  for (const lineSpacing of [0, 12]) {
    const style = new NSMutableParagraphStyle();
    style.lineSpacing = lineSpacing;   // extra pt between the lines of a paragraph
    const title = lineSpacing ? 'Loose, lineSpacing 12' : 'Tight, the default';
    add('', font16, 'label', 0).attributedText = new NSAttributedString(`${title}. The same 16 pt text, ` +
      'with more or less room between its lines.', { font: font16, foregroundColor: 'label', paragraphStyle: style });
  }

  section('Attributed strings');
  // One label, many styles: each range of an attributed string carries its own attributes
  const body = UIFont.systemFontOfSize(17);
  const source = 'Bold, italic, purple, underlined and struck-through words, all in one label.';
  const rich = new NSMutableAttributedString(source, { font: body, foregroundColor: 'label' });
  /** @param {string} word @param {NSAttributedStringAttributesInit} attributes */
  const styleWord = (word, attributes) => rich.addAttributes(attributes, { range: new NSRange(source.indexOf(word), word.length) });
  styleWord('Bold', { font: UIFont.boldSystemFontOfSize(17) });
  styleWord('italic', { font: UIFont.italicSystemFontOfSize(17) });
  styleWord('purple', { foregroundColor: 'systemPurple' });
  styleWord('underlined', { underlineStyle: ['single'] });
  styleWord('struck-through', { strikethroughStyle: ['single'] });
  add('', body, 'label', 0).attributedText = rich;
  // An SF Symbol (one of the system's built-in icons) inline with the text, as a text attachment
  const star = UIImage.systemImageNamed('star.fill');
  if (star) {
    const attachment = NSTextAttachment.textAttachmentWithImage(star);
    attachment.bounds = new CGRect(0, -3, 18, 18);   // origin on the baseline; negative y moves it down
    const rating = new NSMutableAttributedString('Rated ', { font: body, foregroundColor: 'label' });
    rating.appendAttributedString(NSAttributedString.attributedStringWithAttachment(attachment));
    rating.appendAttributedString(new NSAttributedString(' 4.8 by 1,024 readers', { font: body, foregroundColor: 'label' }));
    add('', body).attributedText = rating;
  }

  console.log('text example ready');
});
