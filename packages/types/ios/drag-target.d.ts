// Changing where scrolling stops when a drag ends: the beforedragend event of UIScrollView.

/**
 * The scroll view's `beforedragend` event: at the moment the finger lifts, the system asks on the
 * spot where to stop. Dispatched synchronously, not cancelable. Change `targetContentOffset` in
 * the listener and scrolling stops there.
 */
interface UIScrollViewDragEndEvent extends Event {
  /** The velocity at release, in pt/ms. */
  readonly velocity: CGPoint;
  /**
   * The stopping point. Initially the one the system computed; when what you write is not a point,
   * the system's is used.
   */
  get targetContentOffset(): CGPoint;
  set targetContentOffset(value: CGPointLike);
}
