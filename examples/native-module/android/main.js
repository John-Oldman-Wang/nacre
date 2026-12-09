/// <reference types="@nacrejs/types/android" />
// Native modules on Android: run `npm run build:module` before `npm start` (see ../README.md).
// Demonstrates checking module availability, sync calls/throws, async Promises/rejections, and events.

const { status, label, button, show, describe } = layoutPage();

// 1. Check whether the native module is built into the app before getting it
if (!application.nativeModules.has('greeter')) {
  status.text = 'The greeter module is not in this app. Run npm run build:module, then npm start again.';
  console.warn('the greeter module is missing: run npm run build:module, then npm start again');
} else {
  const greeter = application.nativeModules.get('greeter');
  status.text = 'Registered modules: ' + application.nativeModules.names.join(', ') +
                '\nSync: ' + greeter.methods.sync.join(', ') + '\nAsync: ' + greeter.methods.async.join(', ');

  // 2. Synchronous call & synchronous native error
  button('greet("Ada")', () => show(String(greeter.call('greet', 'Ada'))));
  button('greet("") — throws', () => {
    try {
      greeter.call('greet', '');
    } catch (error) {
      show('Caught ' + describe(error));
    }
  });

  // 3. Asynchronous Promise (runs on a background thread without blocking UI)
  button('countPrimes(10,000,000)', () => {
    show('Counting on a background thread…');
    greeter.callAsync('countPrimes', 10_000_000).then((result) => {
      const { count, milliseconds } = /** @type {{ count: number, milliseconds: number }} */ (result);
      show(count.toLocaleString() + ' primes below 10,000,000, in ' + milliseconds + ' ms');
    }, (error) => show('Failed: ' + describe(error)));
  });
  button('countPrimes(1e9) — rejects', () => {
    greeter.callAsync('countPrimes', 1e9).catch((error) => show('Rejected with ' + describe(error)));
  });

  // 4. Native events emitted by the module
  const ticks = label('Ticks: none yet', 17, '#202020');
  greeter.addEventListener('tick', (event) => {
    const { count } = /** @type {{ count: number }} */ (event.detail);
    ticks.text = 'Ticks: ' + count;
  });
  let ticking = false;
  const toggle = button('Start ticking', () => {
    ticking = !ticking;
    greeter.call(ticking ? 'startTicking' : 'stopTicking');
    toggle.text = ticking ? 'Stop ticking' : 'Start ticking';
    console.log(ticking ? 'ticking started' : 'ticking stopped');
  });
}

// ---- Page layout ----
function layoutPage() {
  const column = new LinearLayout();
  column.orientation = 'vertical';
  column.background = new ColorDrawable('#ffffff');
  column.paddingStart = 20;
  column.paddingEnd = 20;

  application.addEventListener('activitycreate', (e) => {
    const activity = e.activity;
    activity.contentView = column;
    activity.addEventListener('windowinsetschange', () => {
      const insets = activity.windowInsets;
      if (insets === null) return;
      column.paddingTop = insets.systemBars.top + 24;
      column.paddingBottom = insets.systemBars.bottom + 24;
    });
    if (application.nativeModules.has('greeter')) console.log('native-module example ready');
  });

  /** @param {string} text @param {number} size @param {string} color */
  function label(text, size, color) {
    const view = new TextView();
    view.text = text;
    view.textSize = size;
    view.textColor = color;
    view.layout = { width: 'matchParent', margin: { top: 12 } };
    column.addView(view);
    return view;
  }
  /** @param {string} title @param {() => void} onClick */
  function button(title, onClick) {
    const view = new TextView();
    view.text = title;
    view.textSize = 17;
    view.textColor = '#1a5fb4';
    view.paddingTop = 10;
    view.paddingBottom = 10;
    view.layout = { width: 'matchParent' };
    view.background = new RippleDrawable('#1a5fb420');
    view.addEventListener('click', onClick);
    column.addView(view);
    return view;
  }

  label('Native module', 28, '#202020');
  const status = label('', 14, '#666666');
  const output = label('Tap a button below.', 17, '#202020');
  /** @param {string} text */
  const show = (text) => { output.text = text; console.log(text); };
  /** @param {unknown} error */
  const describe = (error) => {
    const e = /** @type {NativeModuleError} */ (error);
    return e.name + ': ' + e.message + (e.code === undefined ? '' : ' (code ' + e.code + ')');
  };
  return { status, label, button, show, describe };
}
