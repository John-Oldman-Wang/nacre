// RecyclerView decorations (item offsets & declarative solid dividers) and custom ItemAnimator.

// ---- Enums ----

/** Which axis dividers separate items along (`RecyclerViewItemDecoration.divider.orientation`). */
type DividerOrientation = 'vertical' | 'horizontal' | 'both';

// ---- ItemDecoration ----

/** Per-side item offsets in dp (missing sides default to `0`; negative values are allowed). */
interface RecyclerViewItemOffsets {
  left?: number;
  top?: number;
  right?: number;
  bottom?: number;
}

/** Frozen item offsets read back from `RecyclerViewItemDecoration`. */
interface RecyclerViewItemOffsetsSnapshot {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/** Solid-color divider configuration for `RecyclerViewItemDecoration`. */
interface RecyclerViewDividerOptions {
  /** Required CSS color string (hex or `rgb()`/`rgba()`/`transparent`). */
  color: string;
  /** Divider thickness in dp. Defaults to `1`. */
  thickness?: number;
  /** Axis along which dividers separate items. Defaults to `'vertical'`. */
  orientation?: DividerOrientation;
  /** Start inset along the divider line in dp. Defaults to `0`. */
  insetStart?: number;
  /** End inset along the divider line in dp. Defaults to `0`. */
  insetEnd?: number;
  /** Whether to draw a divider before the first item/row/column. Defaults to `false`. */
  showBeforeFirst?: boolean;
  /** Whether to draw a divider after the last item/row/column. Defaults to `false`. */
  showAfterLast?: boolean;
  /**
   * When `true`, paints over item bounds in `onDrawOver` without reserving extra layout space;
   * when `false`, paints underneath items in `onDraw` and reserves `thickness` space. Defaults to
   * `false`.
   */
  drawOver?: boolean;
  /** Which `viewType`s receive this divider; `null` means all. Defaults to `null`. */
  viewTypes?: readonly string[] | null;
}

/** Frozen divider configuration read back from `RecyclerViewItemDecoration`. */
interface RecyclerViewDividerSnapshot {
  readonly color: string;
  readonly thickness: number;
  readonly orientation: DividerOrientation;
  readonly insetStart: number;
  readonly insetEnd: number;
  readonly showBeforeFirst: boolean;
  readonly showAfterLast: boolean;
  readonly drawOver: boolean;
  readonly viewTypes: readonly string[] | null;
}

interface RecyclerViewItemDecorationOptions {
  /** Default item offsets in dp. */
  offsets?: RecyclerViewItemOffsets | null;
  /** Per-`viewType` offset overrides in dp. */
  offsetsByViewType?: Readonly<Record<string, RecyclerViewItemOffsets>> | null;
  /** Declarative solid-color divider configuration. */
  divider?: RecyclerViewDividerOptions | null;
}

/**
 * Item offsets and declarative solid-color dividers for `RecyclerView`. Pure JS state that can be
 * shared across multiple lists; modifying its properties invalidates attached lists automatically.
 */
declare class RecyclerViewItemDecoration {
  constructor(options?: RecyclerViewItemDecorationOptions | null);
  /** Default item offsets in dp. Frozen on read; writing `null` resets to all `0`. */
  get offsets(): RecyclerViewItemOffsetsSnapshot;
  set offsets(value: RecyclerViewItemOffsets | null);
  /** Per-`viewType` offset overrides in dp. Frozen on read; writing `null` resets to `{}`. */
  get offsetsByViewType(): Readonly<Record<string, RecyclerViewItemOffsetsSnapshot>>;
  set offsetsByViewType(value: Readonly<Record<string, RecyclerViewItemOffsets>> | null);
  /** Declarative solid-color divider, or `null` for none. Frozen on read. */
  get divider(): RecyclerViewDividerSnapshot | null;
  set divider(value: RecyclerViewDividerOptions | null);
}

// ---- Custom ItemAnimator ----

interface RecyclerViewItemAddAnimationContext {
  readonly view: View;
  readonly id: RecyclerViewItemId;
  readonly viewType: string;
  /** Configured `addDuration` in ms. */
  readonly duration: number;
  /** Aborted if `endAnimation()` / `endAnimations()` cancels this animation. */
  readonly signal: AbortSignal;
  /** Marks this item animation finished manually (automatic if the handler returns a Promise). */
  readonly finish: () => void;
}

interface RecyclerViewItemRemoveAnimationContext {
  readonly view: View;
  readonly id: RecyclerViewItemId;
  readonly viewType: string;
  /** Configured `removeDuration` in ms. */
  readonly duration: number;
  /** Aborted if `endAnimation()` / `endAnimations()` cancels this animation. */
  readonly signal: AbortSignal;
  /** Marks this item animation finished manually (automatic if the handler returns a Promise). */
  readonly finish: () => void;
}

interface RecyclerViewItemMoveAnimationContext {
  readonly view: View;
  readonly id: RecyclerViewItemId;
  readonly viewType: string;
  readonly fromX: number;
  readonly fromY: number;
  readonly toX: number;
  readonly toY: number;
  readonly deltaX: number;
  readonly deltaY: number;
  /** Configured `moveDuration` in ms. */
  readonly duration: number;
  /** Aborted if `endAnimation()` / `endAnimations()` cancels this animation. */
  readonly signal: AbortSignal;
  /** Marks this item animation finished manually (automatic if the handler returns a Promise). */
  readonly finish: () => void;
}

interface RecyclerViewItemChangeAnimationContext {
  readonly oldView: View | null;
  readonly newView: View | null;
  readonly id: RecyclerViewItemId;
  readonly oldViewType: string;
  readonly newViewType: string;
  readonly fromX: number;
  readonly fromY: number;
  readonly toX: number;
  readonly toY: number;
  readonly deltaX: number;
  readonly deltaY: number;
  /** Configured `changeDuration` in ms. */
  readonly duration: number;
  /** Aborted if `endAnimation()` / `endAnimations()` cancels this animation. */
  readonly signal: AbortSignal;
  /** Marks this item animation finished manually (automatic if the handler returns a Promise). */
  readonly finish: () => void;
}

type RecyclerViewItemAddHandler = (context: RecyclerViewItemAddAnimationContext) => void | Promise<unknown>;
type RecyclerViewItemRemoveHandler = (context: RecyclerViewItemRemoveAnimationContext) => void | Promise<unknown>;
type RecyclerViewItemMoveHandler = (context: RecyclerViewItemMoveAnimationContext) => void | Promise<unknown>;
type RecyclerViewItemChangeHandler = (context: RecyclerViewItemChangeAnimationContext) => void | Promise<unknown>;

interface RecyclerViewItemAnimatorOptions {
  /** In ms. Defaults to `120`. */
  addDuration?: number;
  /** In ms. Defaults to `120`. */
  removeDuration?: number;
  /** In ms. Defaults to `250`. */
  moveDuration?: number;
  /** In ms. Defaults to `250`. */
  changeDuration?: number;
  /** Whether item change animations are dispatched. Defaults to `true`. */
  supportsChangeAnimations?: boolean;
  /** Handler called when an item is added. */
  add?: RecyclerViewItemAddHandler | null;
  /** Handler called when an item is removed. */
  remove?: RecyclerViewItemRemoveHandler | null;
  /** Handler called when an item moves. */
  move?: RecyclerViewItemMoveHandler | null;
  /** Handler called when an item changes `viewType`. */
  change?: RecyclerViewItemChangeHandler | null;
}

/**
 * Custom `SimpleItemAnimator` driven by JS callbacks (`add`, `remove`, `move`, `change`). Can be
 * shared by several lists in `RecyclerView.itemAnimator`.
 */
declare class RecyclerViewItemAnimator {
  constructor(options?: RecyclerViewItemAnimatorOptions | null);
  /** In ms. Defaults to `120`. */
  addDuration: number;
  /** In ms. Defaults to `120`. */
  removeDuration: number;
  /** In ms. Defaults to `250`. */
  moveDuration: number;
  /** In ms. Defaults to `250`. */
  changeDuration: number;
  /** Whether item change animations are dispatched. Defaults to `true`. */
  supportsChangeAnimations: boolean;
  /** Callback for item additions, or `null` for none. */
  add: RecyclerViewItemAddHandler | null;
  /** Callback for item removals, or `null` for none. */
  remove: RecyclerViewItemRemoveHandler | null;
  /** Callback for item moves, or `null` for none. */
  move: RecyclerViewItemMoveHandler | null;
  /** Callback for item changes, or `null` for none. */
  change: RecyclerViewItemChangeHandler | null;
  /** Whether any attached list using this animator currently has running item animations. */
  readonly isRunning: boolean;
  /** Cancels any running animation on `view` and resets its animated properties. */
  endAnimation(view: View): void;
  /** Cancels all running animations on attached lists using this animator. */
  endAnimations(): void;
}

// ---- RecyclerView decoration members ----

interface RecyclerView {
  /** Decorations added to this list, in draw order. Frozen. Defaults to `[]`. */
  readonly itemDecorations: readonly RecyclerViewItemDecoration[];
  /**
   * Adds a decoration at `index` (or at the end if omitted). Throws `InvalidStateError` if already
   * added to this list, or `RangeError` if `index` is out of range.
   */
  addItemDecoration(decoration: RecyclerViewItemDecoration, index?: number): void;
  /** Removes a decoration from this list. Throws `NotFoundError` if not present. */
  removeItemDecoration(decoration: RecyclerViewItemDecoration): void;
  /** Invalidates item offsets and redraws decorations. Throws `InvalidStateError` while free. */
  invalidateItemDecorations(): void;
}
