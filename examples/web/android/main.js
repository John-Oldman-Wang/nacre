/// <reference types="@nacrejs/types/android" />
// Web pages on Android: WebView with a preload script, two-way IPC and shared session cookies.

// Loaded as a data: URL with SITE as base URL so the page and native cookies share https://example.com.
const ORIGIN = 'https://example.com';
const SITE = ORIGIN + '/';
const fs = application.fileSystem;

application.addEventListener('activitycreate', (e) => {
  const { row, log, mountWebView } = layoutPage(e.activity);

  // 1. Create the WebView with a preload script (relative to assets/) that exposes `app`
  const web = new WebView({ webPreferences: { preload: 'web/preload.js' } });
  const contents = web.webContents;
  const cookies = contents.session.cookies;

  // 2. Page -> App (request / response): handle ipcRenderer.invoke('device-info')
  contents.ipc.handle('device-info', (event) => {
    if (!event.sender.getURL().startsWith(SITE)) throw new Error('not allowed');
    log('the page asked which device this is');
    const model = Build.MANUFACTURER + ' ' + Build.MODEL;
    return { model, system: 'Android ' + Build.VERSION.RELEASE };
  });

  // 3. App -> Page: push messages to ipcRenderer.on('note')
  let notes = 0;
  row([['Send to page', () => {
    notes += 1;
    contents.send('note', 'Note #' + notes + ' from native code');
    log('sent note #' + notes);
  }]]);

  // 4. Session cookies shared between native code and the page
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

  // 5. Attach the WebView to the activity before loading assets/web/index.html
  mountWebView(web);
  fs.readText(fs.assets + '/web/index.html')
    .then((html) => contents.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html),
                                     { baseURLForDataURL: SITE }))
    .then(() => console.log('web example ready'), (error) => log('could not load the page: ' + error));
});

// ---- Page layout ----
/** @param {Activity} activity */
function layoutPage(activity) {
  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.background = new ColorDrawable('#ffffff');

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

  const logView = new TextView();
  logView.textSize = 12;
  logView.textColor = '#5f6368';
  logView.typeface = Typeface.MONOSPACE;
  logView.minLines = 4;
  logView.maxLines = 4;
  logView.layout = { width: 'matchParent', height: 'wrapContent', margin: { top: 12, bottom: 12 } };
  /** @type {string[]} */
  const lines = [];
  /** @param {string} text */
  const log = (text) => {
    lines.unshift(text);
    logView.text = lines.slice(0, 4).join('\n');
    console.log(text);
  };

  /** @param {[string, () => unknown][]} items */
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
      const ripple = new RippleDrawable('#00000020');
      ripple.content = fill;
      button.background = ripple;
      button.layout = { width: 0, height: 'matchParent', weight: 1, margin: { start: index === 0 ? 0 : 8 } };
      button.addEventListener('click', () => {
        Promise.resolve(onClick()).catch((error) => log('failed: ' + error));
      });
      bar.addView(button);
    });
    panel.addView(bar);
  };

  /** @param {WebView} web */
  const mountWebView = (web) => {
    panel.addView(logView);
    web.layout = { width: 'matchParent', height: 0, weight: 1 };
    root.addView(web);
    activity.contentView = root;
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
  };
  return { row, log, mountWebView };
}
