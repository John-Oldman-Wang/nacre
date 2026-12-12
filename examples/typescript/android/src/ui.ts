// Typed Android View helpers over Nacre's global classes.

const BOLD = Typeface.create(null, { weight: 600 });

export function rounded(color: string, radius: number): GradientDrawable {
  const shape = new GradientDrawable();
  shape.color = color;
  shape.cornerRadius = radius;
  return shape;
}

export function Label(text: string, size = 16, bold = false, color = '#1b1f2a'): TextView {
  const view = new TextView();
  view.text = text;
  view.textSize = size;
  if (bold) view.typeface = BOLD;
  view.textColor = color;
  return view;
}

export function ActionButton(title: string, onClick: () => void, color = '#2f6fed', textColor = '#ffffff'): TextView {
  const ripple = new RippleDrawable('#ffffff44');
  ripple.content = rounded(color, 8);
  const button = Label(title, 15, true, textColor);
  button.background = ripple;
  button.gravity = ['centerHorizontal', 'centerVertical'];
  Object.assign(button, { paddingStart: 12, paddingEnd: 12, paddingTop: 10, paddingBottom: 10 });
  button.addEventListener('click', onClick);
  return button;
}

export function TextInput(hint: string, imeAction: ImeAction, onSubmit: (value: string) => void): EditText {
  const field = new EditText();
  field.hint = hint;
  field.isMultiline = false;
  field.imeAction = imeAction;
  field.textSize = 16;
  field.background = rounded('#f2f3f5', 8);
  Object.assign(field, { paddingStart: 12, paddingEnd: 12, paddingTop: 10, paddingBottom: 10 });
  field.addEventListener('imeaction', (ev) => {
    ev.preventDefault();
    const trimmed = field.text.trim();
    if (trimmed !== '') onSubmit(trimmed);
    field.text = '';
    field.blur();
  });
  return field;
}

export function Section(container: LinearLayout, title: string, ...views: View[]): void {
  const heading = Label(title, 14, true, '#6b7280');
  heading.layout = { margin: { bottom: 6 } };
  container.addView(heading);

  const card = new LinearLayout();
  card.orientation = 'vertical';
  card.background = rounded('#ffffff', 12);
  Object.assign(card, { paddingStart: 14, paddingEnd: 14, paddingTop: 12, paddingBottom: 12 });
  card.layout = { width: 'matchParent', margin: { bottom: 16 } };
  views.forEach((view, index) => {
    if (index > 0 && !view.layout.margin) view.layout = { ...view.layout, margin: { top: 10 } };
    card.addView(view);
  });
  container.addView(card);
}

export function layoutPage(activity: Activity): LinearLayout {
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
