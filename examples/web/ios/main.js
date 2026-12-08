/// <reference types="@nacrejs/types" />
//
// Web pages: native controls on top, a WebView below showing the page in assets/web/index.html.
// - A preload script (assets/web/preload.js) runs in the page first and gives it an `app` object
// - The page asks the app which device this is and gets an answer (request / response)
// - "Send to page" pushes a note that the page lists (app to page)
// - Cookies through the page's session: set, list and clear them; the page shows document.cookie

// contents.loadFile(fs.assets + '/web/index.html') would show this page too, but under a file://
// address: no website, so no cookies to share (the app sets cookies for http(s) addresses only).
// Loaded as a data: URL with SITE as its base address, the same HTML counts as SITE (it references
// no files there), and the app and the page see the same cookies.
const ORIGIN = 'https://example.com';
const SITE = ORIGIN + '/';
const fs = application.fileSystem;

application.addEventListener('sceneconnect', (e) => {
  const win = new UIWindow(e.scene);
  const page = new UIViewController();
  page.view.backgroundColor = 'systemBackground';
  win.rootViewController = page;
  win.makeKeyAndVisible();

  // The native part: a column at the top of the safe area (clear of the notch)
  const column = new UIStackView();
  column.axis = 'vertical';
  column.spacing = 10;
  column.translatesAutoresizingMaskIntoConstraints = false;
  page.view.addSubview(column);

  const title = new UILabel();
  title.text = 'Web page';
  title.font = UIFont.systemFontOfSize(28, { weight: 'bold' });
  title.textColor = 'label';
  column.addArrangedSubview(title);

  /** A row of equal-width buttons @param {[string, () => unknown][]} items */
  const row = (items) => {
    const bar = new UIStackView();
    bar.spacing = 8;
    bar.distribution = 'fillEqually';
    for (const [text, onClick] of items) {
      const button = UIButton.buttonWithType('system');
      button.setTitle(text, { forState: ['normal'] });
      button.backgroundColor = 'tertiarySystemFill';
      button.layer.cornerRadius = 10;
      button.heightAnchor.constraintEqualToConstant(40).isActive = true;
      button.addEventListener('click', () => {
        Promise.resolve(onClick()).catch((error) => log('failed: ' + error));
      });
      bar.addArrangedSubview(button);
    }
    column.addArrangedSubview(bar);
  };

  // The log: the last four lines, newest first (a long line wraps and pushes the oldest out)
  const logView = new UITextView();
  logView.isEditable = false;
  logView.font = UIFont.monospacedSystemFontOfSize(12);
  logView.textColor = 'secondaryLabel';
  logView.backgroundColor = 'secondarySystemBackground';
  logView.layer.cornerRadius = 10;
  logView.heightAnchor.constraintEqualToConstant(80).isActive = true;
  /** @type {string[]} */
  const lines = [];
  /** Shows a line in the log and prints it to the console @param {string} text */
  const log = (text) => {
    lines.unshift(text);
    logView.text = lines.slice(0, 4).join('\n');
    console.log(text);
  };

  // The web view. The preload script is read now and runs in every page it loads
  const web = new WebView({ webPreferences: { preload: fs.assets + '/web/preload.js' } });
  const contents = web.webContents;
  const cookies = contents.session.cookies;

  // Page to app, request / response: what this returns is what ipcRenderer.invoke() gets
  contents.ipc.handle('device-info', (event) => {
    // Any script in the page can call this, so answer only while it shows our own page
    if (!event.sender.getURL().startsWith(SITE)) throw new Error('not allowed');
    log('the page asked which device this is');
    const device = UIDevice.currentDevice;
    return { model: device.model, system: device.systemName + ' ' + device.systemVersion };
  });

  let notes = 0;
  row([['Send to page', () => {
    notes += 1;
    // App to page: the preload script's ipcRenderer.on('note') receives it
    contents.send('note', 'Note #' + notes + ' from native code');
    log('sent note #' + notes);
  }]]);

  // Cookies of SITE. After a change the app tells the page to read document.cookie again
  let sets = 0;
  row([
    ['Set cookie', async () => {
      sets += 1;
      await cookies.set({ url: SITE, name: 'from_app', value: String(sets) });
      log('set from_app=' + sets);
      contents.send('cookies-changed');
    }],
    ['List', async () => {
      const list = await cookies.get({ url: SITE });
      log(list.length === 0 ? 'no cookies' : list.map((c) => c.name + '=' + c.value).join('; '));
    }],
    ['Clear', async () => {
      await contents.session.clearStorageData({ origin: ORIGIN, storages: ['cookies'] });
      log('cleared the cookies of ' + ORIGIN);
      contents.send('cookies-changed');
    }],
  ]);
  column.addArrangedSubview(logView);

  // The web view takes the rest of the screen, down to the home indicator
  web.translatesAutoresizingMaskIntoConstraints = false;
  page.view.addSubview(web);
  const safe = page.view.safeAreaLayoutGuide;
  NSLayoutConstraint.activateConstraints([
    column.topAnchor.constraintEqualToAnchor(safe.topAnchor, { constant: 8 }),
    column.leadingAnchor.constraintEqualToAnchor(safe.leadingAnchor, { constant: 16 }),
    column.trailingAnchor.constraintEqualToAnchor(safe.trailingAnchor, { constant: -16 }),
    web.topAnchor.constraintEqualToAnchor(column.bottomAnchor, { constant: 12 }),
    web.leadingAnchor.constraintEqualToAnchor(safe.leadingAnchor),
    web.trailingAnchor.constraintEqualToAnchor(safe.trailingAnchor),
    web.bottomAnchor.constraintEqualToAnchor(safe.bottomAnchor),
  ]);

  // Read the page from the app bundle and load it under SITE (see the top of this file)
  fs.readText(fs.assets + '/web/index.html')
    .then((html) => contents.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html),
                                     { baseURLForDataURL: SITE }))
    .then(() => console.log('web example ready'), (error) => log('could not load the page: ' + error));
});
