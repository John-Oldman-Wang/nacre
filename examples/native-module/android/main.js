/// <reference types="@nacrejs/types/android" />
//
// Calling a native module of your own. The module's native half is Kotlin, in greeter/: build it
// with `npm run build:module` before `npm start` (see ../README.md). It registers the name
// "greeter" with a synchronous method, an asynchronous one, and an event; this screen calls each
// of them and shows what comes back, errors included.

// The UI is built once, when the process starts, and put into each activity that arrives
const column = new LinearLayout();
column.orientation = 'vertical';
column.background = new ColorDrawable('#ffffff');
column.paddingStart = 20;
column.paddingEnd = 20;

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
  // A ripple where the finger touches: the pressed feedback Android users expect
  view.background = new RippleDrawable('#1a5fb420');
  view.addEventListener('click', onClick);
  column.addView(view);
  return view;
}

label('Native module', 28, '#202020');
const status = label('', 14, '#666666');
const output = label('Tap a button below.', 17, '#202020');
/** @param {string} text */
function show(text) {
  output.text = text;
  console.log(text);
}
/** @param {unknown} error */
function describe(error) {
  const e = /** @type {NativeModuleError} */ (error);
  return e.name + ': ' + e.message + (e.code === undefined ? '' : ' (code ' + e.code + ')');
}

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.contentView = column;
  // Keep the content clear of the status bar and the navigation bar
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    column.paddingTop = insets.systemBars.top + 24;
    column.paddingBottom = insets.systemBars.bottom + 24;
  });
  if (application.nativeModules.has('greeter')) console.log('native-module example ready');
});

// A module that is not installed (or not built) is simply not there: ask before getting it.
// Reading application.nativeModules the first time is what creates the module providers
if (!application.nativeModules.has('greeter')) {
  status.text = 'The greeter module is not in this app. Run npm run build:module, then npm start again.';
  console.warn('the greeter module is missing: run npm run build:module, then npm start again');
} else {
  const greeter = application.nativeModules.get('greeter');
  status.text = 'Registered modules: ' + application.nativeModules.names.join(', ') +
                '\nSync: ' + greeter.methods.sync.join(', ') + '\nAsync: ' + greeter.methods.async.join(', ');

  // Synchronous: the value comes back on the spot; a native error is thrown right here
  button('greet("Ada")', () => show(String(greeter.call('greet', 'Ada'))));
  button('greet("") — throws', () => {
    try {
      greeter.call('greet', '');
    } catch (error) {
      show('Caught ' + describe(error));
    }
  });

  // Asynchronous: a Promise, settled from a background thread; the UI keeps responding meanwhile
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

  // Events: native code emits "tick" every second while ticking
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
