/// <reference types="@nacrejs/types" />
//
// Nacre's minimal example. The whole app is this one file: the window, pages and UI are all built
// by JS, with not a single line of orchestration in the native layer.

// Build the window when a scene connects. An iPhone app normally has only one scene
application.addEventListener('sceneconnect', (e) => {
  const win = new UIWindow(e.scene);
  const page = new UIViewController();
  page.view.backgroundColor = 'systemBackground';
  win.rootViewController = page;
  win.makeKeyAndVisible();

  const label = new UILabel();
  label.text = 'Hello, Nacre';
  label.font = UIFont.systemFontOfSize(28, { weight: 'semibold' });
  label.textColor = 'label';
  label.textAlignment = 'center';
  label.translatesAutoresizingMaskIntoConstraints = false;
  page.view.addSubview(label);

  const button = UIButton.buttonWithType('system');
  button.setTitle('点我', { forState: ['normal'] });
  button.translatesAutoresizingMaskIntoConstraints = false;
  page.view.addSubview(button);

  let taps = 0;
  button.addEventListener('click', () => {
    taps++;
    label.text = taps === 1 ? '点了 1 次' : '点了 ' + taps + ' 次';
  });

  // Layout uses Auto Layout anchors, matching the native way one to one
  const safe = page.view.safeAreaLayoutGuide;
  NSLayoutConstraint.activateConstraints([
    label.centerXAnchor.constraintEqualToAnchor(safe.centerXAnchor),
    label.centerYAnchor.constraintEqualToAnchor(safe.centerYAnchor),
    button.topAnchor.constraintEqualToAnchor(label.bottomAnchor, { constant: 24 }),
    button.centerXAnchor.constraintEqualToAnchor(safe.centerXAnchor),
  ]);

  console.log('hello 跑起来了');
});
