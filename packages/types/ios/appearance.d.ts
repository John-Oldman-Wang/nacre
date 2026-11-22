// iOS native symbols. See the notes in types/ios.d.ts for the rules.
//
// A page appearing and disappearing: four events, on UIViewController and its subclasses.

/**
 * The four events for a page appearing and disappearing.
 *
 * - `'beforeappear'`: the page's view is about to appear on screen
 * - `'appear'`: the page's view has appeared and the transition animation has finished
 * - `'beforedisappear'`: the page's view is about to leave the screen
 * - `'disappear'`: the page's view has left the screen
 *
 * "Appearing" is not just the first time: coming back from the next page, a full-screen page on
 * top being dismissed, and switching back to this tab all dispatch them again.
 */
type UIViewControllerAppearanceEventType =
  | 'beforeappear' | 'appear' | 'beforedisappear' | 'disappear';

/** The event object for those four events. */
declare class UIViewControllerAppearanceEvent extends Event {
  constructor(type: string, init?: EventInit & Partial<Pick<UIViewControllerAppearanceEvent, 'animated'>>);
  /** Whether this appearance or disappearance has a transition animation. */
  readonly animated: boolean;
}

// Merged into the page's event map; subclasses of the page (navigation controller, tab
// controller…) inherit it
interface UIViewControllerEventMap {
  'beforeappear': UIViewControllerAppearanceEvent;
  'appear': UIViewControllerAppearanceEvent;
  'beforedisappear': UIViewControllerAppearanceEvent;
  'disappear': UIViewControllerAppearanceEvent;
}
