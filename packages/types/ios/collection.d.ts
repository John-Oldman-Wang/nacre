// iOS native symbols. See the notes in types/ios.d.ts for the rules.
//
// Lists: UICollectionView, its cells, the list layout, and the machinery that supplies data as
// "snapshots of identifiers" (NSDiffableDataSourceSnapshot, UICollectionViewDiffableDataSource).
//
// UICollectionView **is a UIScrollView**: all the scroll view's properties and events are there.

/**
 * The position of an item in a list: item `item` in section `section`, both counted from 0.
 *
 * As with other structs, the fields are **read-only** and writing one throws `TypeError`. Both
 * fields are non-negative integers: fractions are truncated toward zero, negatives throw
 * `TypeError`.
 *
 * Positions change with the data: after inserts and deletes the same item has a different
 * `NSIndexPath`. To remember an item over time, keep its identifier and convert it when needed
 * with the data source's `indexPathForItemIdentifier()`.
 */
declare class NSIndexPath {
  /** @param section Which section @param item Which item within the section */
  constructor(section: number, item: number);
  readonly section: number;
  readonly item: number;
  /** The same number as `item`. Apple's table view documentation calls it row. */
  readonly row: number;
  /** Corresponds to ObjC's `+indexPathForItem:inSection:`. */
  static indexPathForItem(item: number, options: { inSection: number }): NSIndexPath;
  /**
   * Corresponds to ObjC's `+indexPathForRow:inSection:`; the result is the same as the previous
   * one.
   */
  static indexPathForRow(row: number, options: { inSection: number }): NSIndexPath;
}

/** Writes also accept a plain object with the same fields; reads always return an `NSIndexPath`. */
type NSIndexPathLike = NSIndexPath | { section: number; item: number };

/**
 * Identifiers of sections and items: strings or integers. Within one snapshot, section
 * identifiers are unique, and item identifiers are unique too (items in different sections
 * cannot repeat either). `'1'` and `1` are two different identifiers.
 */
type DiffableIdentifier = string | number;

/**
 * The look of a list.
 *
 * - `'plain'`: full-width rows, no gaps between sections
 * - `'grouped'`: gaps between sections, full-width rows
 * - `'insetGrouped'`: sections are rounded cards inset on the left and right
 * - `'sidebar'`: sidebar style
 * - `'sidebarPlain'`: sidebar style without section backgrounds
 */
type UICollectionLayoutListAppearance =
  | 'plain' | 'grouped' | 'insetGrouped' | 'sidebar' | 'sidebarPlain';

/**
 * Where section headers come from.
 *
 * - `'none'`: no headers (the default)
 * - `'firstItemInSection'`: the first item of each section is used as its header
 *
 * ObjC also has `supplementary` (the header is a separate view), which is not supported yet:
 * writing it throws `TypeError`.
 */
type UICollectionLayoutListHeaderMode = 'none' | 'firstItemInSection';

/**
 * Where to leave an item in the visible area when scrolling to it or selecting it. At most one of
 * the three vertical values and at most one of the three horizontal values; an empty array means
 * no scrolling.
 */
type UICollectionViewScrollPosition =
  | 'top' | 'centeredVertically' | 'bottom'
  | 'left' | 'centeredHorizontally' | 'right';

/**
 * The list's own four events; each event object carries `indexPath`. It also has the scroll
 * view's eight.
 *
 * - `'itemselect'`: the user selected an item. Not dispatched when code calls
 *   `selectItemAtIndexPath()`
 * - `'itemdeselect'`: the user deselected an item. Not dispatched when code deselects
 * - `'beforedisplay'`: an item's cell is about to appear on screen
 * - `'displayend'`: an item's cell left the screen
 */
type UICollectionViewEventType =
  | 'itemselect' | 'itemdeselect' | 'beforedisplay' | 'displayend';

/** The event object for the list's four events. */
declare class UICollectionViewItemEvent extends Event {
  constructor(type: string, init?: EventInit & Partial<Pick<UICollectionViewItemEvent, 'indexPath'>>);
  /**
   * The item's position when the event happened. Listeners run a little later: if the data
   * changed in the meantime, a different item may now be at this position.
   */
  readonly indexPath: NSIndexPath;
}

/** The event object for each event name on a list: the scroll view's, plus its own four. */
interface UICollectionViewEventMap extends UIScrollViewEventMap {
  'itemselect': UICollectionViewItemEvent;
  'itemdeselect': UICollectionViewItemEvent;
  'beforedisplay': UICollectionViewItemEvent;
  'displayend': UICollectionViewItemEvent;
}

/** Base class of the objects that decide how cells are arranged. Cannot be constructed. */
declare class UICollectionViewLayout extends NSObject {
  protected constructor();
}

/**
 * Compositional layout. For now it can only be created from a list configuration:
 *
 * ```js
 * const layout = UICollectionViewCompositionalLayout.layoutWithListConfiguration(
 *   new UICollectionLayoutListConfiguration('insetGrouped'));
 * ```
 */
declare class UICollectionViewCompositionalLayout extends UICollectionViewLayout {
  private constructor();
  /**
   * Creates a list layout. The configuration is **copied** in at this moment; changing
   * `configuration` afterwards does not affect the layout already created.
   */
  static layoutWithListConfiguration(
    configuration: UICollectionLayoutListConfiguration,
  ): UICollectionViewCompositionalLayout;
}

/** Configuration of a list layout: appearance, separators, background color, section headers. */
declare class UICollectionLayoutListConfiguration extends NSObject {
  constructor(appearance: UICollectionLayoutListAppearance);
  /** The appearance given at creation. */
  readonly appearance: UICollectionLayoutListAppearance;
  /** Whether separators are drawn between rows. Defaults to `true`. */
  showsSeparators: boolean;
  /**
   * The list's background color. Defaults to `null`, meaning the appearance's own background color.
   */
  backgroundColor: ColorValue | null;
  /** Where section headers come from. Defaults to `'none'`. */
  headerMode: UICollectionLayoutListHeaderMode;
}

/** Base class of reusable views in a list. Cannot be constructed. */
declare class UICollectionReusableView extends UIView {
  protected constructor();
  /** The reuse identifier used to dequeue it. */
  readonly reuseIdentifier: string | null;
}

/**
 * A cell: the view for one item in a list. **It cannot be created with `new`**; get one only
 * with `dequeueReusableCellWithReuseIdentifier()` inside the data source's `cellProvider`.
 *
 * Cells are reused: once an item scrolls off screen, its cell is used to show another item. So
 * `cellProvider` must set all of the cell's content every time and cannot assume it is fresh.
 */
declare class UICollectionViewCell extends UICollectionReusableView {
  protected constructor();
  /** Where your own subviews go. Add subviews to it, not directly to the cell. */
  readonly contentView: UIView;
  /**
   * The cell's content: text, secondary text, image. What you write is a **copy**, so changing
   * that object later does not affect the cell; what you read is a copy too. Writing `null`
   * clears it, leaving only your own subviews in `contentView`.
   */
  contentConfiguration: UIListContentConfiguration | null;
  /** Whether it is selected. Usually managed by the list; no need to write it yourself. */
  isSelected: boolean;
  /** Whether it is pressed. Usually managed by the list; no need to write it yourself. */
  isHighlighted: boolean;
}

/**
 * The cell used in list layouts: it knows the list's appearance and can provide matching default
 * content styles.
 */
declare class UICollectionViewListCell extends UICollectionViewCell {
  protected constructor();
  /** A content configuration matching this list's appearance, with no content yet. */
  defaultContentConfiguration(): UIListContentConfiguration;
}

/**
 * The content of one row: main text, secondary text, an image on the left. It is just data and
 * is shown only after being written to a cell's `contentConfiguration`.
 *
 * ```js
 * const content = cell.defaultContentConfiguration();
 * content.text = 'Order 1024';
 * content.secondaryText = 'Shipped';
 * cell.contentConfiguration = content;
 * ```
 */
declare class UIListContentConfiguration extends NSObject {
  private constructor();
  /** A style with one line of main text. */
  static cellConfiguration(): UIListContentConfiguration;
  /** A style with a line of secondary text below the main text. */
  static subtitleCellConfiguration(): UIListContentConfiguration;
  /** A style with the main text on the left and the secondary text on the right. */
  static valueCellConfiguration(): UIListContentConfiguration;
  /** Main text. Defaults to `null`. */
  text: string | null;
  /** Secondary text. Defaults to `null`. */
  secondaryText: string | null;
  /** The image on the left. Defaults to `null`. */
  image: UIImage | null;
}

/**
 * Lists and grids. Data is not given to it directly: create a
 * `UICollectionViewDiffableDataSource` attached to it and put snapshots into the data source.
 *
 * ```js
 * const list = new UICollectionView(
 *   UICollectionViewCompositionalLayout.layoutWithListConfiguration(
 *     new UICollectionLayoutListConfiguration('insetGrouped')));
 * list.registerClass(UICollectionViewListCell, { forCellWithReuseIdentifier: 'row' });
 * ```
 */
declare class UICollectionView extends UIScrollView {
  /** @throws {TypeError} `layout` is not a layout object. */
  constructor(layout: UICollectionViewLayout);

  /** The layout given at creation. */
  readonly collectionViewLayout: UICollectionViewLayout;
  /** The data source attached to it. `null` if none is attached yet. */
  readonly dataSource: UICollectionViewDiffableDataSource | null;
  /** Whether the user can select items. Defaults to `true`. */
  allowsSelection: boolean;
  /** Whether several items can be selected at once. Defaults to `false`. */
  allowsMultipleSelection: boolean;
  /** The current number of sections. */
  readonly numberOfSections: number;
  /** The cells currently on screen. Order is not guaranteed. */
  readonly visibleCells: UICollectionViewCell[];
  /** The positions of the items currently on screen. Order is not guaranteed. */
  readonly indexPathsForVisibleItems: NSIndexPath[];
  /** The positions of the selected items. An empty array when nothing is selected. */
  readonly indexPathsForSelectedItems: NSIndexPath[];

  /**
   * Registers a kind of cell, referred to by `identifier` when dequeuing.
   *
   * @throws {TypeError} `cellClass` is not `UICollectionViewCell` or a subclass of it, or is a JS
   * subclass (the system creates the cells from the native class, so it would never be built); the
   * identifier is an empty string.
   */
  registerClass(
    cellClass: typeof UICollectionViewCell,
    options: { forCellWithReuseIdentifier: string },
  ): void;
  /**
   * Gets a cell to show item `forIndexPath`, reusing one if available and creating one
   * otherwise. **Only callable inside the data source's `cellProvider`**, one cell per request.
   *
   * What you get is the class given at registration. Its type defaults to
   * `UICollectionViewListCell` (the one that goes with list layouts); when the registered class
   * is `UICollectionViewCell`, it has no `defaultContentConfiguration()`.
   *
   * @throws {TypeError} The identifier was never registered; called outside `cellProvider`.
   */
  dequeueReusableCellWithReuseIdentifier<Cell extends UICollectionViewCell = UICollectionViewListCell>(
    identifier: string,
    options: { forIndexPath: NSIndexPathLike },
  ): Cell;
  /** The number of items in a section. @throws {TypeError} No such section. */
  numberOfItemsInSection(section: number): number;
  /** The current cell for an item. `null` when it is not on screen or there is no such item. */
  cellForItemAtIndexPath(indexPath: NSIndexPathLike): UICollectionViewCell | null;
  /** Which item a cell is currently showing. `null` when it is not on screen. */
  indexPathForCell(cell: UICollectionViewCell): NSIndexPath | null;
  /**
   * Which item a point in the list's coordinate space falls on. `null` when it falls on no item.
   */
  indexPathForItemAtPoint(point: CGPointLike): NSIndexPath | null;
  /**
   * Selects an item. Passing `null` as `indexPath` deselects everything. Does not dispatch
   * `itemselect`.
   *
   * @throws {TypeError} No such item.
   */
  selectItemAtIndexPath(
    indexPath: NSIndexPathLike | null,
    options?: { animated?: boolean; scrollPosition?: readonly UICollectionViewScrollPosition[] },
  ): void;
  /** Deselects an item. Does not dispatch `itemdeselect`. @throws {TypeError} No such item. */
  deselectItemAtIndexPath(indexPath: NSIndexPathLike, options?: { animated?: boolean }): void;
  /**
   * Scrolls to an item.
   *
   * @throws {TypeError} No such item.
   */
  scrollToItemAtIndexPath(
    indexPath: NSIndexPathLike,
    options: { atScrollPosition: readonly UICollectionViewScrollPosition[]; animated?: boolean },
  ): void;

  addEventListener<K extends keyof UICollectionViewEventMap>(
    type: K,
    callback: ((event: UICollectionViewEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  /**
   * Other names are treated as custom events: `dispatchEvent` is a public API, so JS can dispatch
   * its own events.
   */
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof UICollectionViewEventMap>(
    type: K,
    callback: ((event: UICollectionViewEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}

/**
 * A snapshot of a list's data: which sections there are, which items are in each section, and in
 * what order. It holds only identifiers, no content; content is looked up by identifier in
 * `cellProvider`.
 *
 * To change the data, create a new snapshot (or take the current one from the data source and
 * modify it) and hand it to `applySnapshot()`. The system compares the two and works out the
 * inserts, deletes and moves.
 *
 * Every modifying method throws `TypeError` when an identifier breaks the rules: it is not a
 * string or integer, it duplicates an existing one, or the section or item it refers to does not
 * exist.
 */
declare class NSDiffableDataSourceSnapshot extends NSObject {
  constructor();
  /** The total number of items. */
  readonly numberOfItems: number;
  /** The total number of sections. */
  readonly numberOfSections: number;
  /** The identifiers of all sections, in order. */
  readonly sectionIdentifiers: DiffableIdentifier[];
  /** The identifiers of all items, concatenated in section order. */
  readonly itemIdentifiers: DiffableIdentifier[];

  /** The number of items in a section. @throws {TypeError} No such section. */
  numberOfItemsInSection(sectionIdentifier: DiffableIdentifier): number;
  /** The identifiers of the items in a section. @throws {TypeError} No such section. */
  itemIdentifiersInSectionWithIdentifier(sectionIdentifier: DiffableIdentifier): DiffableIdentifier[];
  /** Which section an item is in. `null` when there is no such item. */
  sectionIdentifierForSectionContainingItemIdentifier(
    itemIdentifier: DiffableIdentifier,
  ): DiffableIdentifier | null;
  /** The item's index among all items. -1 when absent. */
  indexOfItemIdentifier(itemIdentifier: DiffableIdentifier): number;
  /** The section's index. -1 when absent. */
  indexOfSectionIdentifier(sectionIdentifier: DiffableIdentifier): number;

  /** Appends sections at the end. */
  appendSectionsWithIdentifiers(sectionIdentifiers: readonly DiffableIdentifier[]): void;
  /** Inserts sections before or after a section. Give exactly one of the two keys. */
  insertSectionsWithIdentifiers(
    sectionIdentifiers: readonly DiffableIdentifier[],
    options:
      | { beforeSectionWithIdentifier: DiffableIdentifier }
      | { afterSectionWithIdentifier: DiffableIdentifier },
  ): void;
  /** Deletes sections, along with their items. Identifiers that do not exist are ignored. */
  deleteSectionsWithIdentifiers(sectionIdentifiers: readonly DiffableIdentifier[]): void;
  /** Moves a section before or after another one. */
  moveSectionWithIdentifier(
    sectionIdentifier: DiffableIdentifier,
    options:
      | { beforeSectionWithIdentifier: DiffableIdentifier }
      | { afterSectionWithIdentifier: DiffableIdentifier },
  ): void;
  /**
   * Marks sections whose content changed: their cells are fetched again when the snapshot is
   * applied.
   */
  reloadSectionsWithIdentifiers(sectionIdentifiers: readonly DiffableIdentifier[]): void;

  /**
   * Appends items at the end of a section. Without `intoSectionWithIdentifier`, they go into the
   * last section.
   *
   * @throws {TypeError} There are no sections at all.
   */
  appendItemsWithIdentifiers(
    itemIdentifiers: readonly DiffableIdentifier[],
    options?: { intoSectionWithIdentifier?: DiffableIdentifier },
  ): void;
  /** Inserts items before or after an item. Give exactly one of the two keys. */
  insertItemsWithIdentifiers(
    itemIdentifiers: readonly DiffableIdentifier[],
    options:
      | { beforeItemWithIdentifier: DiffableIdentifier }
      | { afterItemWithIdentifier: DiffableIdentifier },
  ): void;
  /** Deletes items. Identifiers that do not exist are ignored. */
  deleteItemsWithIdentifiers(itemIdentifiers: readonly DiffableIdentifier[]): void;
  /** Deletes all sections and items. */
  deleteAllItems(): void;
  /** Moves an item before or after another one. */
  moveItemWithIdentifier(
    itemIdentifier: DiffableIdentifier,
    options:
      | { beforeItemWithIdentifier: DiffableIdentifier }
      | { afterItemWithIdentifier: DiffableIdentifier },
  ): void;
  /**
   * Marks items whose content changed: when the snapshot is applied they are fetched again into
   * a new cell. When only the content changed and you want to keep the existing cell, use
   * `reconfigureItemsWithIdentifiers()`.
   */
  reloadItemsWithIdentifiers(itemIdentifiers: readonly DiffableIdentifier[]): void;
  /**
   * Marks items whose content changed: when the snapshot is applied, the content is set again on
   * the existing cell.
   */
  reconfigureItemsWithIdentifiers(itemIdentifiers: readonly DiffableIdentifier[]): void;
}

/**
 * A list's data source. Attach it to a list when creating it, then put snapshots into it and the
 * list shows the items in the snapshot.
 *
 * ```js
 * const source = new UICollectionViewDiffableDataSource(list, {
 *   cellProvider(collectionView, indexPath, id) {
 *     const cell = collectionView.dequeueReusableCellWithReuseIdentifier('row', { forIndexPath: indexPath });
 *     const content = cell.defaultContentConfiguration();
 *     content.text = titles.get(id);
 *     cell.contentConfiguration = content;
 *     return cell;
 *   },
 * });
 * ```
 */
declare class UICollectionViewDiffableDataSource extends NSObject {
  /**
   * @param options.cellProvider Called **synchronously** when the system needs to show an item,
   * and must return that item's cell. The system waits while it runs, so do only two things in
   * it: get a cell and set its content. If it throws or returns no cell, the exception is
   * reported through the `error` event on `application` and the item shows blank.
   * @throws {TypeError} `collectionView` is not a list; `cellProvider` is not a function.
   */
  constructor(
    collectionView: UICollectionView,
    options: {
      cellProvider: (
        collectionView: UICollectionView,
        indexPath: NSIndexPath,
        itemIdentifier: DiffableIdentifier,
      ) => UICollectionViewCell;
    },
  );

  /**
   * A copy of the data currently shown. Changing it does not affect the list; call
   * `applySnapshot()` after changing it.
   */
  snapshot(): NSDiffableDataSourceSnapshot;
  /**
   * Makes the list show this snapshot. The system compares it with the current data and works
   * out the differences.
   *
   * @param options.animatingDifferences Whether to animate the differences. Defaults to `true`.
   * @returns Resolves when the list has finished updating (when animated, when the animation
   * ends).
   * @throws {TypeError} `snapshot` is not a snapshot.
   */
  applySnapshot(
    snapshot: NSDiffableDataSourceSnapshot,
    options?: { animatingDifferences?: boolean },
  ): Promise<void>;
  /**
   * Makes the list show this snapshot by reloading everything, without computing differences. For
   * replacing the data wholesale.
   */
  applySnapshotUsingReloadData(snapshot: NSDiffableDataSourceSnapshot): Promise<void>;
  /** Which item is at a position. `null` when there is no such position. */
  itemIdentifierForIndexPath(indexPath: NSIndexPathLike): DiffableIdentifier | null;
  /** Where an item is now. `null` when there is no such item. */
  indexPathForItemIdentifier(itemIdentifier: DiffableIdentifier): NSIndexPath | null;
  /** The identifier of the section at an index. `null` when absent. */
  sectionIdentifierForIndex(index: number): DiffableIdentifier | null;
  /** The section's index. -1 when absent. */
  indexForSectionIdentifier(sectionIdentifier: DiffableIdentifier): number;
}
