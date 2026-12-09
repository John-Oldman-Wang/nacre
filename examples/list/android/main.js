/// <reference types="@nacrejs/types/android" />
// Lists on Android: RecyclerView reusing views, switching list/grid layout, drag reorder & swipe delete.

const { products, startItems } = buildCatalog();

application.addEventListener('activitycreate', (e) => {
  // 1. Set up RecyclerView with linear/grid layouts and drag/swipe types
  const list = new RecyclerView();
  const column = new LinearLayoutManager();
  const grid = new GridLayoutManager({ spanCount: 3, spanSizes: { header: 3 } });
  list.layoutManager = column;
  list.items = startItems.filter((item) => item.viewType === 'header' || products.has(item.id));
  list.layout = { width: 'matchParent', height: 0, weight: 1 };
  list.dragViewTypes = list.swipeViewTypes = ['card'];
  list.dragDirections = ['up', 'down'];
  list.swipeDirections = ['left', 'right'];

  const { status, toggle } = layoutPage(e.activity, list);

  // 2. Create reusable views once per screenful (`createview`)
  /** @type {WeakMap<View, { fill: GradientDrawable | null, number: number }>} */
  const parts = new WeakMap();
  let created = 0;
  const updateStatus = () => { status.text = `${products.size} items, ${created} views created`; };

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
      view.addEventListener('click', () => {
        const pos = list.positionOf(view);
        if (pos !== null) console.log('tapped ' + titleOf(idOf(list.items[pos])));
      });
    }
    parts.set(view, { fill, number: ++created });
    updateStatus();
    ev.view = view;
  });

  // 3. Populate new or recycled views (`bindview`)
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

  // 4. Swipe dismissal & list/grid toggle
  list.addEventListener('itemdismiss', (ev) => {
    console.log('deleted ' + titleOf(String(ev.id)));
    products.delete(String(ev.id));
    updateStatus();
  });
  toggle.addEventListener('click', () => {
    const toGrid = list.layoutManager === column;
    list.layoutManager = toGrid ? grid : column;
    list.dragDirections = toGrid ? ['up', 'down', 'left', 'right'] : ['up', 'down'];
    list.swipeDirections = toGrid ? [] : ['left', 'right'];
    toggle.text = toGrid ? 'List' : 'Grid';
  });

  console.log('list example ready');
});

// ---- Sample data & page layout ----
function buildCatalog() {
  const names = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
  const colors = ['#ffcdd2', '#f8bbd0', '#e1bee7', '#d1c4e9', '#c5cae9',
                  '#bbdefb', '#b2dfdb', '#c8e6c9', '#ffe0b2', '#d7ccc8'];

  /** @type {Map<string, { title: string, color: string }>} */
  const products = new Map();
  /** @type {{ id: string, viewType: string }[]} */
  const startItems = [];
  for (const group of names) {
    startItems.push({ id: 'header-' + group, viewType: 'header' });
    for (let i = 0; i < 20; i++) {
      const n = products.size + 1;
      products.set('item-' + n, { title: 'Item ' + n, color: colors[n % colors.length] });
      startItems.push({ id: 'item-' + n, viewType: 'card' });
    }
  }
  return { products, startItems };
}

/** @param {RecyclerViewItem} item */
const idOf = (item) => String(typeof item === 'object' ? item.id : item);
/** @param {string} id */
const titleOf = (id) => products.get(id)?.title ?? id;

/** @param {string} color @param {number} radius */
function pressable(color, radius) {
  const fill = new GradientDrawable();
  fill.color = color;
  fill.cornerRadius = radius;
  const ripple = new RippleDrawable('#00000033');
  ripple.content = fill;
  return { ripple, fill };
}

/** @param {Activity} activity @param {RecyclerView} list */
function layoutPage(activity, list) {
  const status = new TextView();
  status.layout = { width: 0, height: 'wrapContent', weight: 1 };
  const toggle = new TextView();
  toggle.text = 'Grid';
  toggle.background = pressable('#e8f0fe', 18).ripple;
  toggle.paddingStart = toggle.paddingEnd = 16;
  toggle.paddingTop = toggle.paddingBottom = 8;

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

  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    const { systemBars: bars, displayCutout: cutout } = insets;
    root.paddingTop = Math.max(bars.top, cutout.top) + 8;
    root.paddingStart = root.paddingEnd = Math.max(bars.left, bars.right, cutout.left, cutout.right);
    list.paddingBottom = Math.max(bars.bottom, cutout.bottom);
  });
  return { status, toggle };
}
