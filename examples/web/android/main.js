/// <reference types="@nacrejs/types/android" />
//
// Web pages: native controls on top, a WebView below showing the page in assets/web/index.html.
// - A preload script (assets/web/preload.js) runs in the page first and gives it an `app` object
// - The page asks the app which device this is and gets an answer (request / response)
// - "Send to page" pushes a note that the page lists (app to page)
// - Cookies through the page's session: set, list and clear them; the page shows document.cookie

// contents.loadFile('web/index.html') would show this page too, but under a file:// address: no
// website, so no cookies to share (the app sets cookies for http(s) addresses only). Loaded as a
// data: URL with SITE as its base address, the same HTML counts as SITE (it references no files
// there), and the app and the page see the same cookies.
const ORIGIN = 'https://example.com';
const SITE = ORIGIN + '/';
const fs = application.fileSystem;

// The runtime outlives activities (the system's windows): build the screen in each new one
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.background = new ColorDrawable('#ffffff');

  // The native part: a column above the web view
  const panel = new LinearLayout();
  panel.orientation = 'vertical';
  panel.layout = { width: 'matchParent', height: 'wrapContent' };
  panel.paddingStart = 16;
  panel.paddingEnd = 16;
  root.addView(panel);

  const title = new TextView();
  title.text = 'Web page';
  title.textSize = 26;
  title.textColor = '#1c1c1e';
  title.typeface = Typeface.create(null, { weight: 700 });
  panel.addView(title);

  /** A row of equal-width buttons @param {[string, () => unknown][]} items */
  const row = (items) => {
    const bar = new LinearLayout();
    bar.layout = { width: 'matchParent', height: 44, margin: { top: 8 } };
    items.forEach(([text, onClick], index) => {
      const button = new TextView();
      button.text = text;
      button.textSize = 15;
      button.textColor = '#0a64d6';
      button.gravity = ['centerHorizontal', 'centerVertical'];
      const fill = new GradientDrawable();
      fill.color = '#eef0f5';
      fill.cornerRadius = 10;
      const ripple = new RippleDrawable('#00000020');  // The pressed effect, inside the fill
      ripple.content = fill;
      button.background = ripple;
      const gap = index === 0 ? 0 : 8;
      button.layout = { width: 0, height: 'matchParent', weight: 1, margin: { start: gap } };
      button.addEventListener('click', () => {
        Promise.resolve(onClick()).catch((error) => log('failed: ' + error));
      });
      bar.addView(button);
    });
    panel.addView(bar);
  };

  // The log: the last four lines, newest first (a long line wraps and pushes the oldest out)
  const logView = new TextView();
  logView.textSize = 12;
  logView.textColor = '#5f6368';
  logView.typeface = Typeface.MONOSPACE;
  logView.minLines = 4;
  logView.maxLines = 4;
  logView.layout = { width: 'matchParent', height: 'wrapContent', margin: { top: 12, bottom: 12 } };
  /** @type {string[]} */
  const lines = [];
  /** Shows a line in the log and prints it to the console @param {string} text */
  const log = (text) => {
    lines.unshift(text);
    logView.text = lines.slice(0, 4).join('\n');
    console.log(text);
  };

  // The web view. The preload script (relative to assets/) runs in every page it loads
  const web = new WebView({ webPreferences: { preload: 'web/preload.js' } });
  const contents = web.webContents;
  const cookies = contents.session.cookies;

  // Page to app, request / response: what this returns is what ipcRenderer.invoke() gets
  contents.ipc.handle('device-info', (event) => {
    // Any script in the page can call this, so answer only while it shows our own page
    if (!event.sender.getURL().startsWith(SITE)) throw new Error('not allowed');
    log('the page asked which device this is');
    const model = Build.MANUFACTURER + ' ' + Build.MODEL;
    return { model, system: 'Android ' + Build.VERSION.RELEASE };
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
  panel.addView(logView);

  // The web view takes the rest of the screen
  web.layout = { width: 'matchParent', height: 0, weight: 1 };
  root.addView(web);
  activity.contentView = root;

  // The content fills the whole window: pad it in by the status bar and the navigation bar
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    const bars = insets.systemBars;
    const rtl = activity.configuration.layoutDirection === 'rtl';
    root.paddingTop = bars.top + 8;
    root.paddingBottom = bars.bottom;
    root.paddingStart = rtl ? bars.right : bars.left;
    root.paddingEnd = rtl ? bars.left : bars.right;
  });

  // Read the page from the project's assets and load it under SITE (see the top of this file).
  // The web view is in the activity by now, which loading needs
  fs.readText(fs.assets + '/web/index.html')
    .then((html) => contents.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html),
                                     { baseURLForDataURL: SITE }))
    .then(() => console.log('web example ready'), (error) => log('could not load the page: ' + error));
});
