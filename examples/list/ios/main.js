/// <reference types="@nacrejs/types" />
// Lists on iOS: one UICollectionView showing 200 items in 10 groups.
//
// - Cells are reused. The list only creates about a screenful of cells and, as you scroll, hands
//   the ones that left the screen back to show new items. Each row says which cell is showing it,
//   so you can watch cell #3 come back further down.
// - Two kinds of cells: the first item of each section is drawn as the section's header, the rest
//   are item rows. Each kind is reused only for its own kind.
// - Tapping a row highlights it, fades the highlight out and logs which item it was.
//
// The data lives in a Map. The list never gets the data itself: it gets a "snapshot" of
// identifiers, and asks for one cell at a time (cellProvider) when an item is about to appear.

const GROUPS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
const PER_GROUP = 20;
// Semantic system colors: they adjust themselves to dark mode
const COLORS = ['systemRed', 'systemOrange', 'systemYellow', 'systemGreen', 'systemMint',
                'systemTeal', 'systemCyan', 'systemBlue', 'systemIndigo', 'systemPurple'];

/** Each item's content, by identifier @type {Map<string, { title: string, color: string }>} */
const products = new Map();
/** Each group's identifiers, header first @type {Map<string, string[]>} */
const groups = new Map();
for (const group of GROUPS) {
  const ids = ['header-' + group];
  for (let i = 0; i < PER_GROUP; i++) {
    const n = products.size + 1;
    products.set('item-' + n, { title: 'Item ' + n, color: COLORS[n % COLORS.length] });
    ids.push('item-' + n);
  }
  groups.set(group, ids);
}

application.addEventListener('sceneconnect', (e) => {
  const win = new UIWindow(e.scene);
  const page = new UIViewController();
  page.view.backgroundColor = 'systemGroupedBackground';
  win.rootViewController = page;
  win.makeKeyAndVisible();

  const title = new UILabel();
  title.text = 'Products';
  title.font = UIFont.boldSystemFontOfSize(28);
  // A live count of the cells the list has created so far
  const status = new UILabel();
  status.font = UIFont.systemFontOfSize(15);
  status.textColor = 'secondaryLabel';

  // A list layout of rounded cards, with the first item of each section drawn as its header
  const config = new UICollectionLayoutListConfiguration('insetGrouped');
  config.headerMode = 'firstItemInSection';
  const list = new UICollectionView(UICollectionViewCompositionalLayout.layoutWithListConfiguration(config));
  // Two kinds of cells, each with its own reuse identifier
  list.registerClass(UICollectionViewListCell, { forCellWithReuseIdentifier: 'header' });
  list.registerClass(UICollectionViewListCell, { forCellWithReuseIdentifier: 'row' });

  /** A number for each cell, given the first time the list hands it to us @type {WeakMap<UICollectionViewCell, number>} */
  const cellNumbers = new WeakMap();
  let created = 0;

  const source = new UICollectionViewDiffableDataSource(list, {
    // Runs synchronously while the system waits: get a cell (a reused one when there is one) and fill it
    cellProvider(collectionView, indexPath, id) {
      const key = String(id);
      const isHeader = key.startsWith('header-');
      const cell = collectionView.dequeueReusableCellWithReuseIdentifier(
        isHeader ? 'header' : 'row', { forIndexPath: indexPath });
      let number = cellNumbers.get(cell);
      if (number === undefined) {
        number = ++created;
        cellNumbers.set(cell, number);
        status.text = created + ' cells created to show ' + products.size + ' items';
      }
      // A reused cell still shows its last item: set everything, every time
      const content = cell.defaultContentConfiguration();
      if (isHeader) {
        content.text = 'Group ' + key.slice('header-'.length);
      } else {
        const product = products.get(key);
        content.text = product === undefined ? key : product.title;
        content.secondaryText = 'Shown by cell #' + number;
        content.image = UIImage.systemImageNamed('circle.fill');
        // The symbol image is drawn in the cell's tint color
        cell.tintColor = product === undefined ? null : product.color;
      }
      cell.contentConfiguration = content;
      return cell;
    },
  });

  // Tapping: the list highlights the row by itself; the event gives a position, turned into an id
  list.addEventListener('itemselect', (event) => {
    const id = source.itemIdentifierForIndexPath(event.indexPath);
    list.deselectItemAtIndexPath(event.indexPath, { animated: true });
    const product = id === null ? undefined : products.get(String(id));
    if (product !== undefined) console.log('tapped ' + product.title);
  });

  for (const view of [title, status, list]) {
    view.translatesAutoresizingMaskIntoConstraints = false;
    page.view.addSubview(view);
  }
  const safe = page.view.safeAreaLayoutGuide;
  NSLayoutConstraint.activateConstraints([
    title.topAnchor.constraintEqualToAnchor(safe.topAnchor, { constant: 8 }),
    title.leadingAnchor.constraintEqualToAnchor(safe.leadingAnchor, { constant: 20 }),
    status.topAnchor.constraintEqualToAnchor(title.bottomAnchor, { constant: 2 }),
    status.leadingAnchor.constraintEqualToAnchor(title.leadingAnchor),
    list.topAnchor.constraintEqualToAnchor(status.bottomAnchor, { constant: 4 }),
    list.leadingAnchor.constraintEqualToAnchor(page.view.leadingAnchor),
    list.trailingAnchor.constraintEqualToAnchor(page.view.trailingAnchor),
    // To the bottom edge: the list itself keeps its last row clear of the home indicator
    list.bottomAnchor.constraintEqualToAnchor(page.view.bottomAnchor),
  ]);

  // One section per group; the system works out what to draw from the identifiers
  const snapshot = new NSDiffableDataSourceSnapshot();
  for (const [group, ids] of groups) {
    snapshot.appendSectionsWithIdentifiers([group]);
    snapshot.appendItemsWithIdentifiers(ids, { intoSectionWithIdentifier: group });
  }
  source.applySnapshot(snapshot, { animatingDifferences: false }).then(() => {
    console.log('list example ready');
  });
});
