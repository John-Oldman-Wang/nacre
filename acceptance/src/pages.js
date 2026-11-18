// A few pages used by router. Also user-side code.
//
// Each page is just a UIViewController with things attached to its view; there is no "component"
// abstraction, which the JS side could likewise build for itself.

/**
 * A page with a title and a column of buttons.
 *
 * @param {object} spec
 * @param {string} spec.title The title in the navigation bar, also the back button text of the next
 *   page
 * @param {UIColor} spec.color Background color
 * @param {string} spec.heading The large line of text in the middle of the page
 * @param {[string, () => void][]} spec.buttons [button text, what a tap does]
 * @param {[string, () => void]} [spec.rightButton] The button on the right of the navigation bar
 */
export function makePage(spec) {
  const page = new UIViewController();
  page.title = spec.title;

  if (spec.rightButton) {
    const [label, onTap] = spec.rightButton;
    const item = new UIBarButtonItem({ title: label, style: 'prominent' });
    item.addEventListener('click', onTap);
    page.navigationItem.rightBarButtonItems = [item];
  }

  const root = page.view;
  root.backgroundColor = spec.color;

  const column = new UIStackView();
  column.translatesAutoresizingMaskIntoConstraints = false;
  column.axis = 'vertical';
  column.alignment = 'fill';
  column.spacing = 12;
  root.addSubview(column);

  const heading = new UILabel();
  heading.text = spec.heading;
  heading.font = UIFont.systemFontOfSize(28, { weight: 'bold' });
  heading.textColor = UIColor.whiteColor;
  heading.textAlignment = 'center';
  heading.numberOfLines = 0;
  column.addArrangedSubview(heading);

  for (const [label, onTap] of spec.buttons) {
    const button = UIButton.buttonWithType('system');
    button.setTitle(label, { forState: ['normal'] });
    button.setTitleColor(spec.color, { forState: ['normal'] });
    button.backgroundColor = UIColor.whiteColor;
    button.layer.cornerRadius = 10;
    button.addEventListener('click', onTap);
    column.addArrangedSubview(button);
    NSLayoutConstraint.activateConstraints([
      button.heightAnchor.constraintEqualToConstant(44),
    ]);
  }

  const guide = root.safeAreaLayoutGuide;
  NSLayoutConstraint.activateConstraints([
    column.leadingAnchor.constraintEqualToAnchor(guide.leadingAnchor, { constant: 24 }),
    column.trailingAnchor.constraintEqualToAnchor(guide.trailingAnchor, { constant: -24 }),
    column.topAnchor.constraintEqualToAnchor(guide.topAnchor, { constant: 40 }),
  ]);

  return page;
}
