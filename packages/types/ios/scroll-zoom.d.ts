// Pinch zoom on a scroll view: which subview zooms, and the zoom events.

interface UIScrollView {
  /**
   * The subview that zooms, normally the scroll view's only content view. `null` (the default)
   * means the scroll view doesn't zoom: pinching does nothing, and `setZoomScale()`, `zoomToRect()`
   * and writing `zoomScale` have no effect. The scroll view doesn't hold it.
   */
  viewForZooming: UIView | null;
}

interface UIScrollViewEventMap {
  /** An animated zoom or a pinch is about to start. Dispatched one turn later; carries no data. */
  'zoombegin': Event;
  /** The zoom scale changed. Coalesced like `scroll`; carries no data, read `zoomScale`. */
  'zoom': Event;
  /** An animated zoom or a pinch finished, after any bounce back into range. Carries no data. */
  'zoomend': Event;
}
