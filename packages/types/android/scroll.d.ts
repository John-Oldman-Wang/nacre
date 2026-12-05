// Scrolling: the scroll position, scroll bars, overscroll effect, fading edges, nested scrolling
// and the scroll event on View (any view can scroll; a plain view does not limit the range), and
// ScrollView and HorizontalScrollView (one content view, scrolling limited to the content's
// extent).
//
// A scroll view holds only one content view, so it is not a ViewGroup and has no addView: its
// content is the read/write `contentView`, like `activity.contentView`. In the tree the content is
// its child (`content.parent` is the scroll view).
//
// Defaults are Android's values without theme styling: scroll bars and fading edges are off, and a
// scroll bar has no thumb until one is given. Lengths are dp, durations milliseconds, velocities
// dp/s.

/**
 * `view.overScrollMode`: whether it can be pulled past the end, following View's OVER_SCROLL_
 * constants.
 */
type OverScrollMode = 'always' | 'ifContentScrolls' | 'never';

/** `view.scrollBarStyle`: inside or outside the padding, overlaying or insetting the content. */
type ScrollBarStyle = 'insideOverlay' | 'insideInset' | 'outsideOverlay' | 'outsideInset';

/** `view.verticalScrollbarPosition`. `'default'` follows the layout direction. */
type VerticalScrollbarPosition = 'default' | 'left' | 'right';

/** One edge for `view.scrollIndicators`. `start` and `end` follow the layout direction. */
type ScrollIndicator = 'top' | 'bottom' | 'left' | 'right' | 'start' | 'end';

/** A direction to scroll in. */
type ScrollDirection = 'up' | 'down' | 'left' | 'right';

// ---- Scroll members on View ----

interface ViewEventMap {
  /**
   * The scroll position changed (by a finger, by code, or by an animation). Read `scrollX` /
   * `scrollY`.
   */
  'scroll': Event;
}

interface View {
  /**
   * The horizontal scroll position, in dp. The system also changes it (a swipe): while attached it
   * reads the system's value. A value written before layout is set once laid out; a scroll view
   * keeps it within its content. Defaults to `0`.
   */
  scrollX: number;
  /**
   * The vertical scroll position, in dp. The system also changes it (a swipe): while attached it
   * reads the system's value. A value written before layout is set once laid out; a scroll view
   * keeps it within its content. Defaults to `0`.
   */
  scrollY: number;
  /** Whether it can scroll further in this direction. `null` while free. */
  canScroll(direction: ScrollDirection): boolean | null;
  /**
   * Whether it can still be pulled past the end (a stretch from Android 12, a glow on 11). Defaults
   * to `'ifContentScrolls'`.
   */
  overScrollMode: OverScrollMode;
  /**
   * Defaults to `false`. A scroll bar also needs a thumb (`verticalScrollbarThumbDrawable`) to
   * show.
   */
  isVerticalScrollBarEnabled: boolean;
  /**
   * Defaults to `false`. A scroll bar also needs a thumb (`horizontalScrollbarThumbDrawable`) to
   * show.
   */
  isHorizontalScrollBarEnabled: boolean;
  /** Whether the scroll bars fade out when not scrolling. Defaults to `false`. */
  isScrollbarFadingEnabled: boolean;
  /** How long the scroll bars take to fade out, in ms. Defaults to `250`. */
  scrollBarFadeDuration: number;
  /** How long after scrolling stops the scroll bars start to fade, in ms. Defaults to `300`. */
  scrollBarDefaultDelayBeforeFade: number;
  /** The scroll bars' thickness, in dp. Defaults to `4`. */
  scrollBarSize: number;
  /** Defaults to `'insideOverlay'`. */
  scrollBarStyle: ScrollBarStyle;
  /** Which side the vertical scroll bar is on. Defaults to `'default'`. */
  verticalScrollbarPosition: VerticalScrollbarPosition;
  /** The vertical scroll bar's thumb; `null` for none. Defaults to `null`. */
  verticalScrollbarThumbDrawable: Drawable | null;
  /** The vertical scroll bar's track; `null` for none. Defaults to `null`. */
  verticalScrollbarTrackDrawable: Drawable | null;
  /** The horizontal scroll bar's thumb; `null` for none. Defaults to `null`. */
  horizontalScrollbarThumbDrawable: Drawable | null;
  /** The horizontal scroll bar's track; `null` for none. Defaults to `null`. */
  horizontalScrollbarTrackDrawable: Drawable | null;
  /**
   * The edges that get a thin line while the content can still scroll toward them. Reads back as
   * written, frozen; if one name is not recognized, the whole write is ignored. Defaults to `[]`.
   */
  scrollIndicators: readonly ScrollIndicator[];
  /** Whether content fades out at the top and bottom edges. Defaults to `false`. */
  isVerticalFadingEdgeEnabled: boolean;
  /** Whether content fades out at the left and right edges. Defaults to `false`. */
  isHorizontalFadingEdgeEnabled: boolean;
  /** How long the fading edges are, in dp. Defaults to `12`. */
  fadingEdgeLength: number;
  /** Whether it takes part in nested scrolling with its parents. Defaults to `false`. */
  isNestedScrollingEnabled: boolean;
}

// ---- ScrollView, HorizontalScrollView ----

/**
 * Scrolls one content view vertically.
 *
 * ```js
 * const scroller = new ScrollView();
 * scroller.contentView = column;
 * scroller.scrollY = 120;
 * ```
 */
declare class ScrollView extends View {
  /** Takes no arguments. The view starts out free. */
  constructor();
  /**
   * The content. Writing a view puts it in (moving it over if it was elsewhere) and takes the
   * previous content out; writing `null` takes the content out. Throws a `HierarchyRequestError`
   * `DOMException` when the view is this view or one of its ancestors. Defaults to `null`.
   */
  contentView: View | null;
  /**
   * Scrolls to this `scrollY` (dp) with an animation. While free, or attached but not laid out yet,
   * it is the same as writing `scrollY`.
   */
  smoothScrollTo(y: number): void;
  /**
   * Flings with this starting velocity, in dp/s (positive is down). Throws an `InvalidStateError`
   * `DOMException` while free.
   */
  fling(velocityY: number): void;
  /**
   * Scrolls to the top or bottom, animated unless `isSmoothScrollingEnabled` is off. Returns
   * whether it scrolled. Throws an `InvalidStateError` `DOMException` while free.
   */
  fullScroll(direction: 'up' | 'down'): boolean;
  /**
   * Scrolls one page up or down, animated unless `isSmoothScrollingEnabled` is off. Returns whether
   * it scrolled. Throws an `InvalidStateError` `DOMException` while free.
   */
  pageScroll(direction: 'up' | 'down'): boolean;
  /**
   * Scrolls as an arrow key would (moving focus if it can). Returns whether it scrolled. Throws an
   * `InvalidStateError` `DOMException` while free.
   */
  arrowScroll(direction: 'up' | 'down'): boolean;
  /**
   * Scrolls until this descendant is visible. While free it is remembered and done after attaching
   * and layout; a later write of `scrollY` cancels it. Throws a `NotFoundError` `DOMException` when
   * the view is not a descendant.
   */
  scrollToDescendant(child: View): void;
  /**
   * Whether the content is stretched to fill the scroll view when it is shorter. Defaults to
   * `false`.
   */
  isFillViewport: boolean;
  /** Whether `fullScroll`, `pageScroll` and `arrowScroll` animate. Defaults to `true`. */
  isSmoothScrollingEnabled: boolean;
  /** Whether the content is clipped to the scroll view's bounds. Defaults to `true`. */
  clipChildren: boolean;
  /** Whether the content is clipped to the area inside the padding. Defaults to `true`. */
  clipToPadding: boolean;
  /**
   * The color of the overscroll glow at the top (used on Android 11 only). Defaults to
   * `'#f5f5f533'`.
   */
  topEdgeEffectColor: string;
  /**
   * The color of the overscroll glow at the bottom (used on Android 11 only). Defaults to
   * `'#f5f5f533'`.
   */
  bottomEdgeEffectColor: string;
}

/** Scrolls one content view horizontally. */
declare class HorizontalScrollView extends View {
  /** Takes no arguments. The view starts out free. */
  constructor();
  /**
   * The content. Writing a view puts it in (moving it over if it was elsewhere) and takes the
   * previous content out; writing `null` takes the content out. Throws a `HierarchyRequestError`
   * `DOMException` when the view is this view or one of its ancestors. Defaults to `null`.
   */
  contentView: View | null;
  /**
   * Scrolls to this `scrollX` (dp) with an animation. While free, or attached but not laid out yet,
   * it is the same as writing `scrollX`.
   */
  smoothScrollTo(x: number): void;
  /**
   * Flings with this starting velocity, in dp/s (positive is right). Throws an `InvalidStateError`
   * `DOMException` while free.
   */
  fling(velocityX: number): void;
  /**
   * Scrolls to the left or right end, animated unless `isSmoothScrollingEnabled` is off. Returns
   * whether it scrolled. Throws an `InvalidStateError` `DOMException` while free.
   */
  fullScroll(direction: 'left' | 'right'): boolean;
  /**
   * Scrolls one page left or right, animated unless `isSmoothScrollingEnabled` is off. Returns
   * whether it scrolled. Throws an `InvalidStateError` `DOMException` while free.
   */
  pageScroll(direction: 'left' | 'right'): boolean;
  /**
   * Scrolls as an arrow key would (moving focus if it can). Returns whether it scrolled. Throws an
   * `InvalidStateError` `DOMException` while free.
   */
  arrowScroll(direction: 'left' | 'right'): boolean;
  /**
   * Whether the content is stretched to fill the scroll view when it is narrower. Defaults to
   * `false`.
   */
  isFillViewport: boolean;
  /** Whether `fullScroll`, `pageScroll` and `arrowScroll` animate. Defaults to `true`. */
  isSmoothScrollingEnabled: boolean;
  /** Whether the content is clipped to the scroll view's bounds. Defaults to `true`. */
  clipChildren: boolean;
  /** Whether the content is clipped to the area inside the padding. Defaults to `true`. */
  clipToPadding: boolean;
  /**
   * The color of the overscroll glow on the left (used on Android 11 only). Defaults to
   * `'#f5f5f533'`.
   */
  leftEdgeEffectColor: string;
  /**
   * The color of the overscroll glow on the right (used on Android 11 only). Defaults to
   * `'#f5f5f533'`.
   */
  rightEdgeEffectColor: string;
}
