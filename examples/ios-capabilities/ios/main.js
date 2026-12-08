/// <reference types="@nacrejs/types" />
/// <reference types="@nacrejs/photos" />
/// <reference types="@nacrejs/local-authentication" />
/// <reference types="@nacrejs/keychain" />
//
// iOS capability packages and vector drawing. Installing a capability package (see package.json)
// is what adds its native classes; their permission sentences are in nacre.config.json.

const SECRET_KEY = 'demo-token';
const POLICY = 'deviceOwnerAuthenticationWithBiometrics'; // Face ID / Touch ID, no passcode

application.addEventListener('sceneconnect', (e) => {
  const win = new UIWindow(e.scene);
  const page = new UIViewController();
  page.view.backgroundColor = 'systemBackground';
  win.rootViewController = page;
  win.makeKeyAndVisible();

  /** @param {UIView} view @param {UIView | UILayoutGuide} to */
  const pin = (view, to) => {
    view.translatesAutoresizingMaskIntoConstraints = false;
    NSLayoutConstraint.activateConstraints([
      view.topAnchor.constraintEqualToAnchor(to.topAnchor),
      view.bottomAnchor.constraintEqualToAnchor(to.bottomAnchor),
      view.leadingAnchor.constraintEqualToAnchor(to.leadingAnchor),
      view.trailingAnchor.constraintEqualToAnchor(to.trailingAnchor),
    ]);
  };
  /** @param {string} text @param {UIFontTextStyle} [style] @param {ColorValue} [color] */
  const label = (text, style = 'subheadline', color = 'label') => {
    const l = new UILabel();
    l.text = text;
    l.numberOfLines = 0; // wrap onto as many lines as needed
    l.font = UIFont.preferredFontForTextStyle(style);
    l.textColor = color;
    return l;
  };

  const scroller = new UIScrollView(); // the page: a column in a scroll view, inside the safe area
  page.view.addSubview(scroller);
  pin(scroller, page.view.safeAreaLayoutGuide);
  const column = new UIStackView();
  column.axis = 'vertical';
  column.spacing = 28;
  column.isLayoutMarginsRelativeArrangement = true;
  column.directionalLayoutMargins = { top: 20, leading: 20, bottom: 32, trailing: 20 };
  scroller.addSubview(column);
  pin(column, scroller.contentLayoutGuide); // the scrollable area is as tall as the column
  column.widthAnchor.constraintEqualToAnchor(scroller.frameLayoutGuide.widthAnchor).isActive = true;
  /** @param {string} title @param {string} note @param {UIView[]} views @param {[string, () => void][]} actions */
  const section = (title, note, views, actions) => {
    const row = new UIStackView(actions.map(([name, action]) => {
      const b = UIButton.buttonWithType('system');
      b.setTitle(name, { forState: ['normal'] });
      b.addEventListener('click', action);
      return b;
    }));
    row.distribution = 'fillEqually'; // a row of equally wide buttons at the bottom
    const stack = new UIStackView([label(title, 'title3'), label(note, 'footnote', 'secondaryLabel'), ...views, row]);
    stack.axis = 'vertical';
    stack.spacing = 10;
    column.addArrangedSubview(stack);
  };

  // ---- @nacrejs/photos: the system photo picker ----
  const preview = new UIImageView();
  preview.contentMode = 'scaleAspectFit';
  preview.backgroundColor = 'secondarySystemBackground';
  preview.heightAnchor.constraintEqualToConstant(180).isActive = true;
  const pick = () => {
    const config = new PHPickerConfiguration();
    config.filter = PHPickerFilter.imagesFilter; // photos only, no videos
    const picker = new PHPickerViewController(config);
    picker.addEventListener('pick', async ({ results }) => {
      picker.dismissViewController({ animated: true }); // the picker never closes itself
      if (results.length === 0) return; // the user tapped Cancel
      preview.image = await results[0].itemProvider.loadObjectOfClass(UIImage);
      console.log('photos: picked a photo');
    });
    page.presentViewController(picker, { animated: true });
  };
  section('Photo picker', 'Runs outside the app and hands over only what the user picks: no permission needed.',
    [preview], [['Pick a photo', pick]]);

  // ---- @nacrejs/local-authentication: Face ID / Touch ID ----
  const probe = new LAContext(); // asking what is available shows no UI
  const why = probe.canEvaluatePolicyError(POLICY); // null when it can be used
  const bio = label(`Biometry: ${probe.biometryType}, ${why === null ? 'ready' : 'not usable: ' + why.name}`);
  const authenticate = async () => {
    const context = new LAContext(); // a fresh context for every attempt
    try {
      await context.evaluatePolicy(POLICY, { localizedReason: 'Unlock the demo secret' });
      bio.text = 'Success: this is the device owner';
    } catch (err) {
      bio.text = 'Not authenticated: ' + /** @type {LAError} */ (err).name; // UserCancelError: canceled
    }
    console.log('face id: ' + bio.text);
  };
  section('Face ID / Touch ID', 'The first use shows NSFaceIDUsageDescription. Simulator: Features > Face ID > ' +
    'Enrolled, then Matching or Non-matching Face.', [bio], [['Authenticate', authenticate]]);

  // ---- @nacrejs/keychain: small secrets, encrypted by iOS ----
  const keyStatus = label('Nothing read yet');
  /** Runs one keychain step and shows the text it returns. @param {() => Promise<string>} step */
  const keychain = (step) => () => step()
    .catch((err) => 'Keychain error: ' + /** @type {KeychainError} */ (err).name)
    .then((text) => {
      keyStatus.text = text;
      console.log('keychain: ' + text);
    });
  const save = keychain(() => // by default readable while unlocked, and it never leaves this device
    application.keychain.set(SECRET_KEY, crypto.randomUUID()).then(() => 'Saved a random token'));
  const read = keychain(async () => 'Read: ' + ((await application.keychain.get(SECRET_KEY)) ?? 'nothing stored'));
  const remove = keychain(() => application.keychain.remove(SECRET_KEY).then(() => 'Deleted'));
  section('Keychain', 'Every call returns a Promise. Save, relaunch the app, Read: still there.',
    [keyStatus], [['Save', save], ['Read', read], ['Delete', remove]]);

  // ---- Vector drawing (core): UIBezierPath describes a shape, a CAShapeLayer draws it ----
  const canvas = new UIView();
  canvas.heightAnchor.constraintEqualToConstant(140).isActive = true;
  /** @param {UIBezierPath} path @param {ColorValue} color */
  const shape = (path, color) => {
    const layer = new CAShapeLayer();
    layer.frame = new CGRect(0, 0, 300, 140); // path coordinates are points from its top-left corner
    layer.path = path;
    layer.fillColor = null; // the default is black; null draws only the outline
    layer.strokeColor = color;
    layer.lineWidth = 8;
    canvas.layer.addSublayer(layer);
  };
  shape(UIBezierPath.bezierPathWithRoundedRect(new CGRect(8, 24, 92, 92), { cornerRadius: 20 }), 'systemTeal');
  shape(UIBezierPath.bezierPathWithArcCenter(new CGPoint(160, 70), // radians, clockwise from 3 o'clock
    { radius: 44, startAngle: -Math.PI / 2, endAngle: Math.PI * 1.5, clockwise: true }), 'systemOrange');
  const wave = new UIBezierPath(); // a cubic curve: the two control points pull it into an S
  wave.moveToPoint(new CGPoint(222, 110));
  wave.addCurveToPoint(new CGPoint(292, 30),
    { controlPoint1: new CGPoint(290, 130), controlPoint2: new CGPoint(224, 10) });
  shape(wave, 'systemPurple');
  const replay = () => { // strokeEnd 0 -> 1 draws each line bit by bit; afterwards it is 1 again
    const draw = CABasicAnimation.animationWithKeyPath('strokeEnd');
    draw.fromValue = 0;
    draw.toValue = 1;
    draw.duration = 1.2; // seconds
    for (const layer of canvas.layer.sublayers) layer.addAnimation(draw, { forKey: 'draw' });
  };
  section('Vector drawing', 'A rounded rectangle, a full-circle arc and a cubic curve, each a stroked path.',
    [canvas], [['Replay the strokes', replay]]);

  console.log('ios-capabilities example ready');
});
