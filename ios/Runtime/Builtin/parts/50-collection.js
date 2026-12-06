// Lists: UICollectionView, cells, list layout, snapshots and the data source
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
//
// Data is supplied as "snapshots of identifiers": JS hands over a snapshot (which sections there
// are, which items each section has, in what order; all identifiers), and when the system needs to
// display an item it asks for its cell on the spot (cellProvider). For the native half and "how a
// cell is brought back", see the top of NacreCollection.mm
(function (ctx) {
  'use strict';

  const {
    POINT_FIELDS,
    colorArg,
    colorString,
    constructNative,
    define,
    defineNativeClass,
    describeValue,
    eventFieldConverters,
    has,
    internalEventHandlers,
    nativeCall,
    nativeCallObject,
    nativeClassCall,
    nativeClassNames,
    nativeNameOf,
    nearestNative,
    nativeGet,
    nativeGetObject,
    nativeGetObjectArray,
    nativeGetOwned,
    nativeSet,
    nativeSetObject,
    nativeSetOwned,
    own,
    ownOne,
    registerBlock,
    releaseBlock,
    requireNative,
    structArg,
    toBoolean,
    toInteger,
    toText,
    toTextOrNull,
  } = ctx;

  // Classes that can only be obtained elsewhere, never `new`ed yourself
  function noPublicInit(newTarget, hint) {
    throw new TypeError(
      'Illegal constructor: ' + nativeNameOf(newTarget) + ' ' + hint);
  }

  // ---- NSIndexPath ----
  // An item's position: item number item in section number section. Follows the existing struct
  // rules: a JS class whose fields are read-only and throw when written. row and item are the same
  // number (Apple's table docs call it row); it isn't enumerable, and JSON has only section and
  // item
  function count(v, what) {
    const n = v === undefined ? 0 : toInteger(v, what);
    if (n < 0) throw new TypeError(what + ' must be a non-negative integer, got ' + n);
    return n;
  }
  function readOnlyField(target, name, value, enumerable) {
    Object.defineProperty(target, name, {
      enumerable,
      get: () => value,
      set() {
        throw new TypeError(
          name + ' is read-only: structs are values, assign a whole new one instead');
      },
    });
  }
  const NSIndexPath = define(globalThis, 'NSIndexPath', class NSIndexPath {
    constructor(section, item) {
      const s = count(section, 'NSIndexPath section');
      const i = count(item, 'NSIndexPath item');
      readOnlyField(this, 'section', s, true);
      readOnlyField(this, 'item', i, true);
      readOnlyField(this, 'row', i, false);
      Object.preventExtensions(this);
    }
    static indexPathForItem(item, options) {
      if (options == null || !has(options, 'inSection')) {
        throw new TypeError('indexPathForItem needs { inSection }');
      }
      return new NSIndexPath(options.inSection, item);
    }
    static indexPathForRow(row, options) {
      if (options == null || !has(options, 'inSection')) {
        throw new TypeError('indexPathForRow needs { inSection }');
      }
      return new NSIndexPath(options.inSection, row);
    }
    toString() { return 'NSIndexPath(' + this.section + ', ' + this.item + ')'; }
  });

  const PATH_FIELDS = ['section', 'item'];
  const toPath = (o) => (o == null ? null : new NSIndexPath(o.section, o.item));
  // What is written may be an NSIndexPath or a plain object with the same fields
  function pathArg(value, what) {
    const o = structArg(value, PATH_FIELDS, what);
    const section = Math.trunc(o.section) + 0;
    const item = Math.trunc(o.item) + 0;
    if (section < 0 || item < 0) {
      throw new TypeError(what + ': section and item must be non-negative integers');
    }
    return { section, item };
  }

  // ---- Identifiers ----
  // Identifiers of sections and items: strings or integers. '1' and 1 are two different
  // identifiers. Other types aren't converted: identifiers exist to be compared, and a quiet
  // conversion (1.5 rounded, an object turning into '[object Object]') could make two different
  // identifiers collide
  function idArg(value, what) {
    if (typeof value === 'string') return value;
    if (typeof value === 'number' && Number.isSafeInteger(value)) return value + 0;
    throw new TypeError(
      what + ': identifiers must be strings or integers, got ' + describeValue(value));
  }
  // A group of identifiers: an array, or another iterable. A string doesn't count as a group
  function idsArg(value, what) {
    if (value == null || typeof value !== 'object' ||
        typeof value[Symbol.iterator] !== 'function') {
      throw new TypeError(what + ' needs an array of identifiers');
    }
    return Array.from(value, (one) => idArg(one, what));
  }
  // "Insert before or after which one": exactly one of the two keys must be given
  function anchorArg(options, beforeKey, afterKey, what) {
    const o = options === undefined || options === null ? {} : options;
    const before = has(o, beforeKey);
    const after = has(o, afterKey);
    if (before === after) {
      throw new TypeError(what + ' needs exactly one of { ' + beforeKey + ' } or { ' + afterKey + ' }');
    }
    return { id: idArg(before ? o[beforeKey] : o[afterKey], what), before };
  }

  // ---- Layout ----
  defineNativeClass('UICollectionViewLayout', class UICollectionViewLayout extends NSObject {
    constructor() {
      noPublicInit(new.target,
        'cannot be constructed; use UICollectionViewCompositionalLayout.layoutWithListConfiguration()');
    }
  });

  defineNativeClass('UICollectionViewCompositionalLayout',
                    class UICollectionViewCompositionalLayout extends UICollectionViewLayout {
    // The configuration is copied into the layout at this moment: changing that configuration
    // object later doesn't affect this layout
    static layoutWithListConfiguration(configuration) {
      return nativeClassCall('UICollectionViewCompositionalLayout',
                             'layoutWithListConfiguration:', [configuration]);
    }
  });

  // Configuration of the list layout. The appearance can only be given at creation
  defineNativeClass('UICollectionLayoutListConfiguration',
                    class UICollectionLayoutListConfiguration extends NSObject {
    constructor(appearance) {
      super();
      constructNative(this, new.target, 'UICollectionLayoutListConfiguration', [appearance]);
    }
    get appearance() { requireNative(this, 'appearance'); return nativeGet(this, 'appearance'); }
    get showsSeparators() {
      requireNative(this, 'showsSeparators');
      return nativeGet(this, 'showsSeparators');
    }
    set showsSeparators(value) {
      requireNative(this, 'showsSeparators');
      nativeSet(this, 'showsSeparators', toBoolean(value));
    }
    // null means the background color that comes with this appearance
    get backgroundColor() {
      requireNative(this, 'backgroundColor');
      return colorString(nativeGetOwned(this, 'backgroundColor'));
    }
    set backgroundColor(value) {
      requireNative(this, 'backgroundColor');
      // Unrecognized color: colorArg has already warned; keep the old value
      const color = colorArg(value, 'backgroundColor');
      if (color === undefined) return;
      nativeSetOwned(this, 'backgroundColor', color);
    }
    get headerMode() { requireNative(this, 'headerMode'); return nativeGet(this, 'headerMode'); }
    set headerMode(value) { requireNative(this, 'headerMode'); nativeSet(this, 'headerMode', value); }
  });

  // ---- Cells ----
  // None of the three classes can be `new`ed: cells are created by the list and can only be
  // obtained inside cellProvider
  const CELL_HINT =
    'is created by the collection view; get one with dequeueReusableCellWithReuseIdentifier() ' +
    'inside cellProvider';
  defineNativeClass('UICollectionReusableView', class UICollectionReusableView extends UIView {
    constructor() { noPublicInit(new.target, CELL_HINT); }
    get reuseIdentifier() {
      requireNative(this, 'reuseIdentifier');
      return nativeGet(this, 'reuseIdentifier');
    }
  });

  defineNativeClass('UICollectionViewCell',
                    class UICollectionViewCell extends UICollectionReusableView {
    // Where your own subviews go. It is a subview of the cell, and the cell holds it
    get contentView() { return nativeGetOwned(this, 'contentView'); }
    // What is written is a copy, and so is what is read: no ownership edge, and every read is a new
    // object
    get contentConfiguration() {
      requireNative(this, 'contentConfiguration');
      return nativeGetObject(this, 'contentConfiguration');
    }
    set contentConfiguration(value) {
      requireNative(this, 'contentConfiguration');
      nativeSetObject(this, 'contentConfiguration', value === undefined ? null : value);
    }
    get isSelected() { requireNative(this, 'isSelected'); return nativeGet(this, 'isSelected'); }
    set isSelected(value) {
      requireNative(this, 'isSelected');
      nativeSet(this, 'isSelected', toBoolean(value));
    }
    get isHighlighted() {
      requireNative(this, 'isHighlighted');
      return nativeGet(this, 'isHighlighted');
    }
    set isHighlighted(value) {
      requireNative(this, 'isHighlighted');
      nativeSet(this, 'isHighlighted', toBoolean(value));
    }
  });

  defineNativeClass('UICollectionViewListCell',
                    class UICollectionViewListCell extends UICollectionViewCell {
    // A content configuration matching this list's appearance, with no content on it yet
    defaultContentConfiguration() {
      return nativeCallObject(this, 'defaultContentConfiguration', []);
    }
  });

  // The content of one row: primary text, secondary text, an image on the left. Just data; it shows
  // only once written to a cell's contentConfiguration
  defineNativeClass('UIListContentConfiguration',
                    class UIListContentConfiguration extends NSObject {
    constructor() {
      noPublicInit(new.target,
        'has no public initializer; use UIListContentConfiguration.cellConfiguration() or ' +
        'cell.defaultContentConfiguration()');
    }
    static cellConfiguration() {
      return nativeClassCall('UIListContentConfiguration', 'cellConfiguration', []);
    }
    static subtitleCellConfiguration() {
      return nativeClassCall('UIListContentConfiguration', 'subtitleCellConfiguration', []);
    }
    static valueCellConfiguration() {
      return nativeClassCall('UIListContentConfiguration', 'valueCellConfiguration', []);
    }
    get text() { requireNative(this, 'text'); return nativeGet(this, 'text'); }
    set text(value) { requireNative(this, 'text'); nativeSet(this, 'text', toTextOrNull(value)); }
    get secondaryText() {
      requireNative(this, 'secondaryText');
      return nativeGet(this, 'secondaryText');
    }
    set secondaryText(value) {
      requireNative(this, 'secondaryText');
      nativeSet(this, 'secondaryText', toTextOrNull(value));
    }
    get image() { requireNative(this, 'image'); return nativeGetOwned(this, 'image'); }
    set image(value) {
      requireNative(this, 'image');
      nativeSetOwned(this, 'image', value === undefined ? null : value);
    }
  });

  // ---- List ----
  const positionsArg = (value, what) => {
    if (!Array.isArray(value)) throw new TypeError(what + ' needs an array of position names');
    return value.map((name) => String(name));
  };

  defineNativeClass('UICollectionView', class UICollectionView extends UIScrollView {
    constructor(layout) {
      super();
      constructNative(this, new.target, 'UICollectionView', [layout]);
      if (nearestNative(new.target) === UICollectionView) own(this, 'collectionViewLayout', layout);
    }

    get collectionViewLayout() { return nativeGetOwned(this, 'collectionViewLayout'); }
    // In UIKit this is weak, and the data source lives as long as the list (the native side holds
    // it with an associated object), so the mirror records it as the list holding the data source
    get dataSource() { return nativeGetOwned(this, 'dataSource'); }

    get allowsSelection() {
      requireNative(this, 'allowsSelection');
      return nativeGet(this, 'allowsSelection');
    }
    set allowsSelection(value) {
      requireNative(this, 'allowsSelection');
      nativeSet(this, 'allowsSelection', toBoolean(value));
    }
    get allowsMultipleSelection() {
      requireNative(this, 'allowsMultipleSelection');
      return nativeGet(this, 'allowsMultipleSelection');
    }
    set allowsMultipleSelection(value) {
      requireNative(this, 'allowsMultipleSelection');
      nativeSet(this, 'allowsMultipleSelection', toBoolean(value));
    }
    get numberOfSections() {
      requireNative(this, 'numberOfSections');
      return nativeGet(this, 'numberOfSections');
    }
    // Cells on screen all came out of dequeue, and their ownership edges were recorded at that
    // moment
    get visibleCells() { return nativeGetObjectArray(this, 'visibleCells'); }
    get indexPathsForVisibleItems() {
      requireNative(this, 'indexPathsForVisibleItems');
      return nativeGet(this, 'indexPathsForVisibleItems').map(toPath);
    }
    get indexPathsForSelectedItems() {
      requireNative(this, 'indexPathsForSelectedItems');
      return nativeGet(this, 'indexPathsForSelectedItems').map(toPath);
    }

    // Registers a kind of cell. Classes can't cross the bridge, so the class name is passed
    registerClass(cellClass, options) {
      const isCell = cellClass === UICollectionViewCell ||
        (typeof cellClass === 'function' && cellClass.prototype instanceof UICollectionViewCell);
      if (!isCell) {
        throw new TypeError('registerClass needs UICollectionViewCell or a subclass of it');
      }
      // The system creates the cells, from the native class: a JS subclass would never be built,
      // and the cells would come back as the native class
      if (!nativeClassNames.has(cellClass)) {
        throw new TypeError(
          'registerClass needs a native cell class: the system creates the cells, so ' +
          (cellClass.name || 'this class') + ' would never be built; register ' +
          nativeNameOf(cellClass) + ' instead');
      }
      const o = options === undefined || options === null ? {} : options;
      if (!has(o, 'forCellWithReuseIdentifier')) {
        throw new TypeError('registerClass needs { forCellWithReuseIdentifier }');
      }
      nativeCall(this, 'registerClass:forCellWithReuseIdentifier:',
                 [nativeClassNames.get(cellClass), toText(o.forCellWithReuseIdentifier)]);
    }

    // Gets a cell. Can only be called inside cellProvider (checked on the native side).
    //
    // While in the reuse pool a cell isn't in the view tree, and no other edge holds its wrapper;
    // if the wrapper were collected, the listeners and custom data attached to it would be lost. So
    // the list holds every cell it has dequeued. The cost: when the system clears the reuse pool
    // these cells aren't freed until the list itself is
    dequeueReusableCellWithReuseIdentifier(identifier, options) {
      const o = options === undefined || options === null ? {} : options;
      const cell = nativeCallObject(
        this, 'dequeueReusableCellWithReuseIdentifier:forIndexPath:',
        [toText(identifier), pathArg(o.forIndexPath, 'dequeueReusableCellWithReuseIdentifier')]);
      ownOne(this, 'cells', cell);
      return cell;
    }

    numberOfItemsInSection(section) {
      return nativeCall(this, 'numberOfItemsInSection:', [toInteger(section, 'section')]);
    }
    cellForItemAtIndexPath(indexPath) {
      return nativeCallObject(this, 'cellForItemAtIndexPath:',
                              [pathArg(indexPath, 'cellForItemAtIndexPath')]);
    }
    indexPathForCell(cell) {
      return toPath(nativeCall(this, 'indexPathForCell:', [cell]));
    }
    indexPathForItemAtPoint(point) {
      return toPath(nativeCall(this, 'indexPathForItemAtPoint:',
                               [structArg(point, POINT_FIELDS, 'indexPathForItemAtPoint')]));
    }

    // indexPath null deselects everything. Doesn't dispatch itemselect
    selectItemAtIndexPath(indexPath, options) {
      const o = options === undefined || options === null ? {} : options;
      const path = indexPath === null ? null : pathArg(indexPath, 'selectItemAtIndexPath');
      nativeCall(this, 'selectItemAtIndexPath:animated:scrollPosition:',
                 [path, has(o, 'animated') ? toBoolean(o.animated) : false,
                  has(o, 'scrollPosition') ? positionsArg(o.scrollPosition, 'scrollPosition') : []]);
    }
    deselectItemAtIndexPath(indexPath, options) {
      const o = options === undefined || options === null ? {} : options;
      nativeCall(this, 'deselectItemAtIndexPath:animated:',
                 [pathArg(indexPath, 'deselectItemAtIndexPath'),
                  has(o, 'animated') ? toBoolean(o.animated) : false]);
    }
    scrollToItemAtIndexPath(indexPath, options) {
      const o = options === undefined || options === null ? {} : options;
      if (!has(o, 'atScrollPosition')) {
        throw new TypeError('scrollToItemAtIndexPath needs { atScrollPosition }');
      }
      nativeCall(this, 'scrollToItemAtIndexPath:atScrollPosition:animated:',
                 [pathArg(indexPath, 'scrollToItemAtIndexPath'),
                  positionsArg(o.atScrollPosition, 'atScrollPosition'),
                  has(o, 'animated') ? toBoolean(o.animated) : false]);
    }
  });

  // The indexPath carried by the list's four events (UICollectionViewItemEvent) crosses the bridge
  // as { section, item } and is turned into an NSIndexPath
  eventFieldConverters.set('UICollectionViewItemEvent', (fields) => (
    fields.indexPath != null ? { indexPath: toPath(fields.indexPath) } : fields));

  // ---- Snapshots ----
  defineNativeClass('NSDiffableDataSourceSnapshot',
                    class NSDiffableDataSourceSnapshot extends NSObject {
    constructor() {
      super();
      constructNative(this, new.target, 'NSDiffableDataSourceSnapshot', []);
    }
    get numberOfItems() { requireNative(this, 'numberOfItems'); return nativeGet(this, 'numberOfItems'); }
    get numberOfSections() {
      requireNative(this, 'numberOfSections');
      return nativeGet(this, 'numberOfSections');
    }
    get sectionIdentifiers() {
      requireNative(this, 'sectionIdentifiers');
      return nativeGet(this, 'sectionIdentifiers');
    }
    get itemIdentifiers() {
      requireNative(this, 'itemIdentifiers');
      return nativeGet(this, 'itemIdentifiers');
    }

    numberOfItemsInSection(sectionIdentifier) {
      return nativeCall(this, 'numberOfItemsInSection:',
                        [idArg(sectionIdentifier, 'numberOfItemsInSection')]);
    }
    itemIdentifiersInSectionWithIdentifier(sectionIdentifier) {
      return nativeCall(this, 'itemIdentifiersInSectionWithIdentifier:',
                        [idArg(sectionIdentifier, 'itemIdentifiersInSectionWithIdentifier')]);
    }
    sectionIdentifierForSectionContainingItemIdentifier(itemIdentifier) {
      return nativeCall(
        this, 'sectionIdentifierForSectionContainingItemIdentifier:',
        [idArg(itemIdentifier, 'sectionIdentifierForSectionContainingItemIdentifier')]);
    }
    indexOfItemIdentifier(itemIdentifier) {
      return nativeCall(this, 'indexOfItemIdentifier:',
                        [idArg(itemIdentifier, 'indexOfItemIdentifier')]);
    }
    indexOfSectionIdentifier(sectionIdentifier) {
      return nativeCall(this, 'indexOfSectionIdentifier:',
                        [idArg(sectionIdentifier, 'indexOfSectionIdentifier')]);
    }

    appendSectionsWithIdentifiers(sectionIdentifiers) {
      nativeCall(this, 'appendSectionsWithIdentifiers:',
                 [idsArg(sectionIdentifiers, 'appendSectionsWithIdentifiers')]);
    }
    insertSectionsWithIdentifiers(sectionIdentifiers, options) {
      const what = 'insertSectionsWithIdentifiers';
      const ids = idsArg(sectionIdentifiers, what);
      const anchor = anchorArg(options, 'beforeSectionWithIdentifier',
                               'afterSectionWithIdentifier', what);
      nativeCall(this, 'insertSectionsWithIdentifiers:', [ids, anchor.id, anchor.before]);
    }
    deleteSectionsWithIdentifiers(sectionIdentifiers) {
      nativeCall(this, 'deleteSectionsWithIdentifiers:',
                 [idsArg(sectionIdentifiers, 'deleteSectionsWithIdentifiers')]);
    }
    moveSectionWithIdentifier(sectionIdentifier, options) {
      const what = 'moveSectionWithIdentifier';
      const anchor = anchorArg(options, 'beforeSectionWithIdentifier',
                               'afterSectionWithIdentifier', what);
      nativeCall(this, 'moveSectionWithIdentifier:',
                 [idArg(sectionIdentifier, what), anchor.id, anchor.before]);
    }
    reloadSectionsWithIdentifiers(sectionIdentifiers) {
      nativeCall(this, 'reloadSectionsWithIdentifiers:',
                 [idsArg(sectionIdentifiers, 'reloadSectionsWithIdentifiers')]);
    }

    // Without intoSectionWithIdentifier the items are added to the last section
    appendItemsWithIdentifiers(itemIdentifiers, options) {
      const what = 'appendItemsWithIdentifiers';
      const o = options === undefined || options === null ? {} : options;
      nativeCall(this, 'appendItemsWithIdentifiers:',
                 [idsArg(itemIdentifiers, what),
                  has(o, 'intoSectionWithIdentifier') ? idArg(o.intoSectionWithIdentifier, what) : null]);
    }
    insertItemsWithIdentifiers(itemIdentifiers, options) {
      const what = 'insertItemsWithIdentifiers';
      const ids = idsArg(itemIdentifiers, what);
      const anchor = anchorArg(options, 'beforeItemWithIdentifier', 'afterItemWithIdentifier', what);
      nativeCall(this, 'insertItemsWithIdentifiers:', [ids, anchor.id, anchor.before]);
    }
    deleteItemsWithIdentifiers(itemIdentifiers) {
      nativeCall(this, 'deleteItemsWithIdentifiers:',
                 [idsArg(itemIdentifiers, 'deleteItemsWithIdentifiers')]);
    }
    deleteAllItems() { nativeCall(this, 'deleteAllItems', []); }
    moveItemWithIdentifier(itemIdentifier, options) {
      const what = 'moveItemWithIdentifier';
      const anchor = anchorArg(options, 'beforeItemWithIdentifier', 'afterItemWithIdentifier', what);
      nativeCall(this, 'moveItemWithIdentifier:',
                 [idArg(itemIdentifier, what), anchor.id, anchor.before]);
    }
    reloadItemsWithIdentifiers(itemIdentifiers) {
      nativeCall(this, 'reloadItemsWithIdentifiers:',
                 [idsArg(itemIdentifiers, 'reloadItemsWithIdentifiers')]);
    }
    reconfigureItemsWithIdentifiers(itemIdentifiers) {
      nativeCall(this, 'reconfigureItemsWithIdentifiers:',
                 [idsArg(itemIdentifiers, 'reconfigureItemsWithIdentifiers')]);
    }
  });

  // ---- Data source ----
  // Data source wrapper -> the user's cellProvider and the list it is connected to. Kept in a
  // WeakMap, so it dies with the wrapper
  const providers = new WeakMap();

  // Applies a snapshot: native calls the registered code once when done, and the Promise resolves
  function applyWith(source, selector, args) {
    let settle;
    const done = new Promise((resolve) => { settle = resolve; });
    const completion = registerBlock(() => settle(undefined), true);
    try {
      nativeCall(source, selector, args.concat([completion]));
    } catch (err) {
      // Native rejected the arguments and nothing started: nobody will ever call this number
      releaseBlock(completion);
      throw err;
    }
    return done;
  }

  defineNativeClass('UICollectionViewDiffableDataSource',
                    class UICollectionViewDiffableDataSource extends NSObject {
    constructor(collectionView, options) {
      super();
      if (nearestNative(new.target) !== UICollectionViewDiffableDataSource) return;
      if (!(collectionView instanceof UICollectionView)) {
        throw new TypeError('UICollectionViewDiffableDataSource needs a UICollectionView');
      }
      const o = options === undefined || options === null ? {} : options;
      if (typeof o.cellProvider !== 'function') {
        throw new TypeError('UICollectionViewDiffableDataSource: cellProvider must be a function');
      }
      constructNative(this, new.target, 'UICollectionViewDiffableDataSource', [collectionView]);
      providers.set(this, { provide: o.cellProvider, collectionView });
      own(collectionView, 'dataSource', this);
    }

    // A copy of the data currently displayed
    snapshot() { return nativeCallObject(this, 'snapshot', []); }

    applySnapshot(snapshot, options) {
      const o = options === undefined || options === null ? {} : options;
      const animating = has(o, 'animatingDifferences') ? toBoolean(o.animatingDifferences) : true;
      return applyWith(this, 'applySnapshot:animatingDifferences:completion:',
                       [snapshot, animating]);
    }
    applySnapshotUsingReloadData(snapshot) {
      return applyWith(this, 'applySnapshotUsingReloadData:completion:', [snapshot]);
    }

    itemIdentifierForIndexPath(indexPath) {
      return nativeCall(this, 'itemIdentifierForIndexPath:',
                        [pathArg(indexPath, 'itemIdentifierForIndexPath')]);
    }
    indexPathForItemIdentifier(itemIdentifier) {
      return toPath(nativeCall(this, 'indexPathForItemIdentifier:',
                               [idArg(itemIdentifier, 'indexPathForItemIdentifier')]));
    }
    sectionIdentifierForIndex(index) {
      return nativeCall(this, 'sectionIdentifierForIndex:', [toInteger(index, 'index')]);
    }
    indexForSectionIdentifier(sectionIdentifier) {
      return nativeCall(this, 'indexForSectionIdentifier:',
                        [idArg(sectionIdentifier, 'indexForSectionIdentifier')]);
    }
  });

  // The system asks for an item's cell on the spot (an internal event native fires with
  // NacreEmitEventSync).
  // Calls the user's cellProvider and hands the cell it returns back to native.
  //
  // Exceptions thrown here (the user's function threw, or returned no cell) are reported through
  // application's error event; when native gets no cell it gives the system a blank one
  internalEventHandlers.set('@cell', (source, request) => {
    const entry = providers.get(source);
    if (entry === undefined) {
      throw new TypeError(
        'UICollectionViewDiffableDataSource: no cellProvider is attached to this data source');
    }
    const cell = entry.provide(entry.collectionView,
                               new NSIndexPath(request.section, request.item), request.id);
    if (!(cell instanceof UICollectionViewCell)) {
      throw new TypeError(
        'cellProvider must return a UICollectionViewCell, got ' + describeValue(cell));
    }
    nativeCall(source, 'nacre:provideCell', [cell]);
  });
})
