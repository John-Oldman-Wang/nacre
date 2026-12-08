/// <reference types="@nacrejs/types" />
//
// Images on iOS: a picture from assets/, a picture from the network, how an image view fits an image
// (contentMode) and clips it, layer styling (corners, border, gradient, shadow) and an animated GIF.

const PHOTO_URL = 'https://picsum.photos/id/1015/600/400';
const BROKEN_URL = 'https://photos.invalid/1015.jpg';   // .invalid never resolves: shows the error state

application.addEventListener('sceneconnect', (e) => {
  const win = new UIWindow(e.scene);
  const page = new UIViewController();
  page.view.backgroundColor = 'systemBackground';
  win.rootViewController = page;
  win.makeKeyAndVisible();

  // The page: a scroll view inside the safe area, holding one vertical stack of sections
  const scroller = new UIScrollView();
  scroller.translatesAutoresizingMaskIntoConstraints = false;
  page.view.addSubview(scroller);
  const column = new UIStackView();
  column.translatesAutoresizingMaskIntoConstraints = false;
  column.axis = 'vertical';
  column.spacing = 36;
  scroller.addSubview(column);
  NSLayoutConstraint.activateConstraints([
    scroller.topAnchor.constraintEqualToAnchor(page.view.safeAreaLayoutGuide.topAnchor),
    scroller.bottomAnchor.constraintEqualToAnchor(page.view.safeAreaLayoutGuide.bottomAnchor),
    scroller.leadingAnchor.constraintEqualToAnchor(page.view.safeAreaLayoutGuide.leadingAnchor),
    scroller.trailingAnchor.constraintEqualToAnchor(page.view.safeAreaLayoutGuide.trailingAnchor),
    column.topAnchor.constraintEqualToAnchor(scroller.contentLayoutGuide.topAnchor, { constant: 16 }),
    column.bottomAnchor.constraintEqualToAnchor(scroller.contentLayoutGuide.bottomAnchor, { constant: -32 }),
    column.leadingAnchor.constraintEqualToAnchor(scroller.contentLayoutGuide.leadingAnchor, { constant: 20 }),
    column.trailingAnchor.constraintEqualToAnchor(scroller.contentLayoutGuide.trailingAnchor, { constant: -20 }),
    column.widthAnchor.constraintEqualToAnchor(scroller.frameLayoutGuide.widthAnchor, { constant: -40 }),
  ]);

  /** @param {string} value @param {number} size @param {string} color @param {UIFontWeight} [weight] */
  function text(value, size, color, weight = 'regular') {
    const label = new UILabel();
    label.text = value;
    label.font = UIFont.systemFontOfSize(size, { weight });
    label.textColor = color;
    label.numberOfLines = 0;
    return label;
  }
  /** A section: title, note, then views. @param {string} title @param {string} note @param {UIView[]} views */
  function section(title, note, views) {
    const stack = new UIStackView([text(title, 22, 'label', 'bold'), text(note, 14, 'secondaryLabel'), ...views]);
    stack.axis = 'vertical';
    stack.spacing = 10;
    column.addArrangedSubview(stack);
  }

  // ---- 1. Pictures bundled with the app: the project's assets/ lands in JS/assets ----
  const photo = UIImage.imageNamed('JS/assets/photo');
  const spinner = UIImage.imageNamed('JS/assets/spinner.gif');   // keep the extension for a GIF
  const localView = new UIImageView();
  localView.image = photo;
  localView.contentMode = 'scaleAspectFit';
  // The view's height follows the photo's aspect ratio (640 × 400), so the photo fills it exactly
  localView.heightAnchor.constraintEqualToAnchor(localView.widthAnchor, { multiplier: 400 / 640 }).isActive = true;
  section('Local image', "UIImage.imageNamed('JS/assets/photo') reads assets/photo.png from the app.", [localView]);

  // ---- 2. A picture from the network: fetch → Blob → UIImage, decoded in the background ----
  const netView = new UIImageView();
  netView.clipsToBounds = true;
  netView.backgroundColor = 'secondarySystemBackground';   // the placeholder until the image arrives
  netView.heightAnchor.constraintEqualToAnchor(netView.widthAnchor, { multiplier: 2 / 3 }).isActive = true;
  const netStatus = text('', 13, 'secondaryLabel');
  /** @param {string} url */
  async function load(url) {
    netView.contentMode = 'center';   // the animated spinner at its own size is the loading indicator
    netView.image = spinner;
    netStatus.text = 'Loading ' + url;
    netStatus.textColor = 'secondaryLabel';
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const image = UIImage.imageWithData(await res.blob());
      if (image === null) throw new Error('the response is not an image');
      netView.contentMode = 'scaleAspectFill';
      netView.image = (await image.prepareForDisplay()) ?? image;
      netStatus.text = `Loaded: ${image.size.width} × ${image.size.height} px`;
    } catch (err) {
      netView.image = null;
      netStatus.text = 'Failed: ' + (err instanceof Error ? err.message : String(err));
      netStatus.textColor = 'systemRed';
    }
    console.log('network image: ' + netStatus.text);
  }
  const actions = new UISegmentedControl(['Reload', 'Try a broken URL']);
  actions.isMomentary = true;   // the segments work as buttons and do not stay selected
  actions.addEventListener('change', () => load(actions.selectedSegmentIndex === 0 ? PHOTO_URL : BROKEN_URL));
  section('Network image', 'fetch() downloads the bytes; UIImage.imageWithData() turns the Blob into an image.',
    [netView, netStatus, actions]);
  load(PHOTO_URL);

  // ---- 3. contentMode: how an image is fitted into a view of another shape ----
  /** @type {UIViewContentMode[]} */
  const modes = ['scaleAspectFit', 'scaleAspectFill', 'scaleToFill', 'center'];
  const box = new UIImageView();
  box.image = photo;
  box.contentMode = modes[0];
  box.clipsToBounds = true;
  box.layer.borderWidth = 1;
  box.layer.borderColor = 'systemBlue';   // a border is drawn on top, so it always shows the bounds
  box.heightAnchor.constraintEqualToConstant(140).isActive = true;
  const picker = new UISegmentedControl(['Fit', 'Fill', 'Stretch', 'Center']);
  picker.selectedSegmentIndex = 0;
  picker.addEventListener('change', () => { box.contentMode = modes[picker.selectedSegmentIndex]; });
  const clip = new UISwitch();
  clip.isOn = true;
  clip.addEventListener('change', () => { box.clipsToBounds = clip.isOn; });
  section('Scale modes', 'The photo in a box (blue outline): contentMode fits it in, clipsToBounds cuts off the rest.',
    [box, picker, new UIStackView([text('Clip to bounds', 16, 'label'), clip])]);

  // ---- 4. Layer styling: rounded corners, a border, a gradient and a shadow ----
  // The shadow goes on an outer view with no background: it takes the shape of what is inside
  const shadow = new UIView();
  shadow.heightAnchor.constraintEqualToConstant(204).isActive = true;
  shadow.layer.shadowOpacity = 0.3;   // 0 by default: no shadow until this is set
  shadow.layer.shadowRadius = 10;
  // Layers take no part in Auto Layout, so the gradient gets a fixed frame
  const gradient = new CAGradientLayer();
  gradient.colors = ['#5856D6', '#FF2D55', '#FF9500'];
  gradient.frame = new CGRect(0, 8, 300, 180);
  gradient.cornerRadius = 24;
  gradient.masksToBounds = true;   // clip the gradient to the rounded corners
  gradient.borderWidth = 3;
  gradient.borderColor = 'white';
  shadow.layer.addSublayer(gradient);
  const inner = new UIImageView();   // the photo, inset 14 pt on the gradient
  inner.image = photo;
  inner.contentMode = 'scaleAspectFill';
  inner.clipsToBounds = true;
  inner.layer.cornerRadius = 10;
  inner.frame = new CGRect(14, 22, 272, 152);
  shadow.addSubview(inner);
  section('Corners, border, gradient, shadow', 'Layer properties: cornerRadius, borderWidth / borderColor, '
    + 'shadowOpacity, and a CAGradientLayer behind the photo.', [shadow]);

  // ---- 5. An animated GIF: an image view plays it by itself ----
  const gifView = new UIImageView();
  gifView.image = spinner;
  gifView.contentMode = 'center';   // its height is the GIF's own (96 pt); in the middle, not stretched
  const info = spinner?.images ? `${spinner.images.length} frames, ${spinner.duration.toFixed(2)} s per loop.` : '';
  section('Animated image', 'Given a GIF, an image view plays all its frames. ' + info, [gifView]);

  console.log('image example ready');
});
