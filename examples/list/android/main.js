/// <reference types="@nacrejs/types/android" />
// Lists on Android: one RecyclerView showing 200 items in 10 groups.
// - Views are reused: the list creates about a screenful of views and refills the ones that scroll
//   off. Each card says which view shows it, so you can watch view #3 come back further down.
// - Two kinds of views (group headers and item cards). The button at the top switches between a
//   list and a three-column grid: only the layout manager changes.
// - Tap a card for a ripple and a log line, long-press to drag it, swipe it sideways to delete it.
// The data lives in a Map; the list only holds ids (`items`).

const GROUPS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
const PER_GROUP = 20;
const COLORS = ['#ffcdd2', '#f8bbd0', '#e1bee7', '#d1c4e9', '#c5cae9',
                '#bbdefb', '#b2dfdb', '#c8e6c9', '#ffe0b2', '#d7ccc8'];

/** Each item's content, by id @type {Map<string, { title: string, color: string }>} */
const products = new Map();
/** The list's content: each group's header, then its items @type {{ id: string, viewType: string }[]} */
const startItems = [];
for (const group of GROUPS) {
  startItems.push({ id: 'header-' + group, viewType: 'header' });
  for (let i = 0; i < PER_GROUP; i++) {
    const n = products.size + 1;
    products.set('item-' + n, { title: 'Item ' + n, color: COLORS[n % COLORS.length] });
    startItems.push({ id: 'item-' + n, viewType: 'card' });
  }
}

/** The id of an entry of `items`, however it was written @param {RecyclerViewItem} item */
const idOf = (item) => String(typeof item === 'object' ? item.id : item);
/** @param {string} id */
const titleOf = (id) => products.get(id)?.title ?? id;

/** A rounded background that ripples while pressed @param {string} color @param {number} radius */
function pressable(color, radius) {
  const fill = new GradientDrawable();
  fill.color = color;
  fill.cornerRadius = radius;
  const ripple = new RippleDrawable('#00000033');
  ripple.content = fill;
  return { ripple, fill };
}

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const list = new RecyclerView();
  const column = new LinearLayoutManager();
  const grid = new GridLayoutManager({ spanCount: 3, spanSizes: { header: 3 } }); // a header fills a line
  list.layoutManager = column;
  list.items = startItems.filter((item) => item.viewType === 'header' || products.has(item.id));
  list.layout = { width: 'matchParent', height: 0, weight: 1 };
  // Long-press drags cards (never headers); swiping a card away deletes it
  list.dragViewTypes = list.swipeViewTypes = ['card'];
  list.dragDirections = ['up', 'down'];
  list.swipeDirections = ['left', 'right'];

  const status = new TextView();
  status.layout = { width: 0, height: 'wrapContent', weight: 1 };
  const toggle = new TextView();
  toggle.text = 'Grid';
  toggle.background = pressable('#e8f0fe', 18).ripple;
  toggle.paddingStart = toggle.paddingEnd = 16;
  toggle.paddingTop = toggle.paddingBottom = 8;

  /** Each view the list asked for: its color and a number @type {WeakMap<View, { fill: GradientDrawable | null, number: number }>} */
  const parts = new WeakMap();
  let created = 0;
  const updateStatus = () => {
    status.text = products.size + ' items, ' + created + ' views created';
  };

  // The system needs one more view of a kind: build it here; what it shows is set in bindview
  list.addEventListener('createview', (ev) => {
    const view = new TextView();
    let fill = null;
    if (ev.viewType === 'header') {
      view.paddingStart = 12;
      view.gravity = ['centerVertical'];
      view.layout = { width: 'matchParent', height: 40 };
    } else {
      const look = pressable('#ffffff', 12);
      fill = look.fill;
      view.background = look.ripple;
      view.gravity = ['centerHorizontal', 'centerVertical'];
      view.layout = { width: 'matchParent', height: 72, margin: 4 };
      // A view shows different items over time: ask the list which one it shows right now
      view.addEventListener('click', () => {
        const position = list.positionOf(view);
        if (position !== null) console.log('tapped ' + titleOf(idOf(list.items[position])));
      });
    }
    created += 1;
    parts.set(view, { fill, number: created });
    updateStatus();
    ev.view = view;
  });

  // The system shows an item in a view, new or reused: set everything the item displays
  list.addEventListener('bindview', (ev) => {
    const cell = ev.view === null ? undefined : parts.get(ev.view);
    if (cell === undefined || !(ev.view instanceof TextView)) return;
    const id = String(ev.id);
    const product = products.get(id);
    if (product === undefined) {
      ev.view.text = 'GROUP ' + id.slice('header-'.length);
    } else {
      ev.view.text = product.title + '\nview #' + cell.number;
      if (cell.fill !== null) cell.fill.color = product.color;
    }
  });

  // A swiped-away card: the list removes it from `items` itself; we remove our data
  list.addEventListener('itemdismiss', (ev) => {
    console.log('deleted ' + titleOf(String(ev.id)));
    products.delete(String(ev.id));
    updateStatus();
  });

  toggle.addEventListener('click', () => {
    const toGrid = list.layoutManager === column;
    list.layoutManager = toGrid ? grid : column;
    list.dragDirections = toGrid ? ['up', 'down', 'left', 'right'] : ['up', 'down'];
    list.swipeDirections = toGrid ? [] : ['left', 'right']; // in the grid, sideways is for dragging
    toggle.text = toGrid ? 'List' : 'Grid';
  });

  const bar = new LinearLayout();
  bar.gravity = ['centerVertical'];
  bar.paddingStart = bar.paddingEnd = 16;
  bar.addView(status);
  bar.addView(toggle);
  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.addView(bar);
  root.addView(list);
  activity.contentView = root;

  // Keep clear of the status bar, the navigation bar and the camera cutout
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    const bars = insets.systemBars;
    const cutout = insets.displayCutout;
    root.paddingTop = Math.max(bars.top, cutout.top) + 8;
    root.paddingStart = root.paddingEnd = Math.max(bars.left, bars.right, cutout.left, cutout.right);
    list.paddingBottom = Math.max(bars.bottom, cutout.bottom);
  });
  console.log('list example ready');
});
