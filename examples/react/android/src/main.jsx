/// <reference types="@nacrejs/types/android" />
// The entry: for each activity, build a scrolling root LinearLayout and let React render <App />
// into it. Bundled into dist/main.js by `npm run build`; see ../README.md for the bundling parameters.
//
// The runtime lives as long as the process, while activities come and go: this file runs once, and
// each new activity (after the user backed out and came back) gets a fresh React root.
import { App } from './App.jsx';
import { render, unmount } from './reconciler.js';

/** Each activity's root, to unmount it when the activity is destroyed @type {WeakMap<Activity, LinearLayout>} */
const roots = new WeakMap();

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  // The page scrolls, so nothing is cut off on a small phone. React renders into `root`, a vertical
  // LinearLayout: each top-level element becomes one of its children
  const scroller = new ScrollView();
  scroller.background = new ColorDrawable('#f2f2f7');
  const root = new LinearLayout();
  root.orientation = 'vertical';
  scroller.contentView = root;
  activity.contentView = scroller;

  // The content fills the window, under the status and navigation bars: pad it by the insets
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    const bars = insets.systemBars;
    const cutout = insets.displayCutout;
    const side = Math.max(bars.left, bars.right, cutout.left, cutout.right) + 16;
    root.paddingStart = side;
    root.paddingEnd = side;
    root.paddingTop = Math.max(bars.top, cutout.top) + 16;
    root.paddingBottom = Math.max(bars.bottom, insets.ime.bottom) + 24;
  });

  render(<App />, root);
  roots.set(activity, root);
  console.log('react example ready');
});

// The activity is going away: unmount, so effects clean up (the ticker clears its timer)
application.addEventListener('activitydestroy', (e) => {
  const root = roots.get(e.activity);
  if (root) unmount(root);
});
