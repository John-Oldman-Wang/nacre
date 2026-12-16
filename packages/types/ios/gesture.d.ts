// iOS native symbols. See the notes in types/ios.d.ts for the rules.
//
// Gesture recognizers: objects attached to a view that dispatch events when they recognize a
// gesture.

/**
 * A recognizer's state.
 *
 * ObjC also has `recognized`, an alias of `ended` (the same numeric value); here there is only
 * `ended`.
 */
type UIGestureRecognizerState =
  | 'possible' | 'began' | 'changed' | 'ended' | 'cancelled' | 'failed';

/** Gesture event names: the four states that are reported. */
type UIGestureRecognizerEventType = 'beforebegin' | 'began' | 'changed' | 'ended' | 'cancelled';

/** Swipe directions. `UISwipeGestureRecognizer.direction` is an array of these. */
type UISwipeGestureRecognizerDirection = 'right' | 'left' | 'up' | 'down';

/**
 * Screen edges. `UIScreenEdgePanGestureRecognizer.edges` is an array of these.
 *
 * ObjC also has `UIRectEdgeAll`, which is not here: list all four edges instead.
 */
type UIRectEdge = 'top' | 'left' | 'bottom' | 'right';

/**
 * Kinds of scroll input. `'discrete'` comes in steps like a mouse wheel, `'continuous'` flows like
 * a trackpad. `UIPanGestureRecognizer.allowedScrollTypesMask` is an array of these.
 */
type UIScrollTypeMask = 'discrete' | 'continuous';

/**
 * The data carried by gesture events.
 *
 * ```js
 * tap.addEventListener('ended', (e) => {
 *   const { location } = e;
 * });
 * ```
 *
 * These two values **can only be taken from the event**: the callback runs after the gesture, so
 * reading the recognizer afterwards does not give the values from that moment.
 *
 * Pan, pinch and rotation events each carry two more fields; see `UIPanGestureRecognizerEvent`,
 * `UIPinchGestureRecognizerEvent` and `UIRotationGestureRecognizerEvent`.
 */
declare class UIGestureRecognizerEvent extends Event {
  constructor(type: string, init?: EventInit & Partial<Pick<UIGestureRecognizerEvent, 'location' | 'numberOfTouches'>>);
  /**
   * The gesture's location, in **the coordinate space of the recognizer's view**, in points. With
   * several fingers, their centroid. For another coordinate space use `view.convertPoint()`.
   */
  readonly location: CGPoint | null;
  /**
   * The number of fingers in the gesture when the event happened. Also 1 in the `ended` of a
   * one-finger gesture when the finger lifts.
   */
  readonly numberOfTouches: number;
}

/**
 * The data carried by pan events (`UIPanGestureRecognizer`,
 * `UIScreenEdgePanGestureRecognizer`).
 */
declare class UIPanGestureRecognizerEvent extends UIGestureRecognizerEvent {
  constructor(type: string, init?: EventInit & Partial<Pick<UIPanGestureRecognizerEvent, 'location' | 'numberOfTouches' | 'translation' | 'velocity'>>);
  /**
   * How far the finger has moved from the start of the gesture up to this event. In **the
   * coordinate space of the recognizer's view**, in points.
   */
  readonly translation: CGPoint;
  /**
   * How fast the finger was moving when this event happened, in points per second, in the same
   * coordinate space.
   */
  readonly velocity: CGPoint;
}

/** The data carried by pinch events (`UIPinchGestureRecognizer`). */
declare class UIPinchGestureRecognizerEvent extends UIGestureRecognizerEvent {
  constructor(type: string, init?: EventInit & Partial<Pick<UIPinchGestureRecognizerEvent, 'location' | 'numberOfTouches' | 'scale' | 'velocity'>>);
  /**
   * The distance between the two fingers as a multiple of what it was at the start. Above 1 when
   * spreading, below 1 when pinching.
   */
  readonly scale: number;
  /** How much `scale` changes per second. */
  readonly velocity: number;
}

/** The data carried by rotation events (`UIRotationGestureRecognizer`). */
declare class UIRotationGestureRecognizerEvent extends UIGestureRecognizerEvent {
  constructor(type: string, init?: EventInit & Partial<Pick<UIRotationGestureRecognizerEvent, 'location' | 'numberOfTouches' | 'rotation' | 'velocity'>>);
  /** How far it has rotated since the start of the gesture, in **radians**. */
  readonly rotation: number;
  /** Rotation speed, in radians per second. */
  readonly velocity: number;
}

/** The event object for each event name on a recognizer. */
interface UIGestureRecognizerEventMap {
  'beforebegin': UIGestureRecognizerEvent;
  'began': UIGestureRecognizerEvent;
  'changed': UIGestureRecognizerEvent;
  'ended': UIGestureRecognizerEvent;
  'cancelled': UIGestureRecognizerEvent;
}

/**
 * The event object for each event name on a pan recognizer (including the screen-edge one).
 * `beforebegin` uses the base class's event object, without the pan fields.
 */
interface UIPanGestureRecognizerEventMap extends UIGestureRecognizerEventMap {
  'began': UIPanGestureRecognizerEvent;
  'changed': UIPanGestureRecognizerEvent;
  'ended': UIPanGestureRecognizerEvent;
  'cancelled': UIPanGestureRecognizerEvent;
}

/**
 * The event object for each event name on a pinch recognizer. `beforebegin` uses the base class's
 * event object.
 */
interface UIPinchGestureRecognizerEventMap extends UIGestureRecognizerEventMap {
  'began': UIPinchGestureRecognizerEvent;
  'changed': UIPinchGestureRecognizerEvent;
  'ended': UIPinchGestureRecognizerEvent;
  'cancelled': UIPinchGestureRecognizerEvent;
}

/**
 * The event object for each event name on a rotation recognizer. `beforebegin` uses the base
 * class's event object.
 */
interface UIRotationGestureRecognizerEventMap extends UIGestureRecognizerEventMap {
  'began': UIRotationGestureRecognizerEvent;
  'changed': UIRotationGestureRecognizerEvent;
  'ended': UIRotationGestureRecognizerEvent;
  'cancelled': UIRotationGestureRecognizerEvent;
}

/**
 * Base class of gesture recognizers. Cannot be created directly with `new`; use its subclasses.
 *
 * A recognizer is not a view. Once attached to a view with `view.addGestureRecognizer()`, it
 * receives the touches on that view **and all its subviews**.
 *
 * The four events are the four states:
 *
 * | Event | When |
 * | --- | --- |
 * | `began` | The moment a continuous gesture (long press, pan, pinch, rotation) is recognized |
 * | `changed` | A continuous gesture is in progress and the fingers moved |
 * | `ended` | A continuous gesture ended normally; **a discrete one (tap, swipe) sends only this, on recognition** |
 * | `cancelled` | A continuous gesture was interrupted (an incoming call, the recognizer was disabled) |
 */
declare class UIGestureRecognizer extends NSObject {
  constructor();
  addEventListener<K extends keyof UIGestureRecognizerEventMap>(
    type: K,
    callback: ((event: UIGestureRecognizerEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof UIGestureRecognizerEventMap>(
    type: K,
    callback: ((event: UIGestureRecognizerEventMap[K]) => void) | null,
  ): void;

  /**
   * The current state. **In a callback you read the state at the moment the callback runs**: in a
   * tap's `ended` callback it is `'possible'` (the recognizer has already reset), and in a long
   * press's `began` callback it is `'began'` while the finger is still down. To know which phase
   * it is, look at the event name.
   */
  readonly state: UIGestureRecognizerState;
  /** The view it is attached to. `null` when not attached. */
  readonly view: UIView | null;
  /**
   * Defaults to `true`. Set to `false` and it stops receiving touches; a gesture being recognized
   * is canceled.
   */
  isEnabled: boolean;
  /**
   * Defaults to `true`: once the gesture is recognized, touches in progress in the view are
   * canceled (controls receive `touchcancel`). `false`: the view receives the rest of the touch as
   * usual.
   */
  cancelsTouchesInView: boolean;
  /** Defaults to `false`. `true`: the view does not receive touch began until recognition fails. */
  delaysTouchesBegan: boolean;
  /** Defaults to `true`: the view receives touch ended only after recognition fails. */
  delaysTouchesEnded: boolean;
  /** The number of fingers in the gesture at this moment. */
  readonly numberOfTouches: number;

  /**
   * Makes this recognizer wait until another recognizer is sure it cannot recognize its gesture.
   * If the other one recognizes it, this one does not. The typical use is a single tap waiting
   * for a double tap to fail:
   *
   * ```js
   * singleTap.requireGestureRecognizerToFail(doubleTap);
   * ```
   *
   * Once set up, the relationship cannot be undone. Neither recognizer keeps the other alive; each
   * must be added to a view.
   */
  requireGestureRecognizerToFail(otherGestureRecognizer: UIGestureRecognizer): void;

  /**
   * Which recognizers it can recognize simultaneously with. Defaults to an empty array: once one
   * recognizer recognizes a gesture, the others do not. UIKit's own recognizers can be included,
   * such as `scroll.panGestureRecognizer`.
   *
   * Supported on recognizers you created with `new` and on `UINavigationController`'s built-in
   * recognizers (via a forwarding delegate). Writing this on recognizers whose delegate belongs to
   * internal UIKit views (such as a scroll view's built-in pan) throws `TypeError`.
   */
  get recognizesSimultaneouslyWith(): UIGestureRecognizer[];
  set recognizesSimultaneouslyWith(value: readonly UIGestureRecognizer[]);
}

/** Tap. A discrete gesture: dispatches `ended` once when recognized. */
declare class UITapGestureRecognizer extends UIGestureRecognizer {
  constructor();
  /** How many taps it takes. Defaults to 1; set to 2 for a double tap. */
  numberOfTapsRequired: number;
  /** How many fingers it takes. Defaults to 1. */
  numberOfTouchesRequired: number;
}

/**
 * Long press. A continuous gesture: dispatches `began` once pressed long enough, `changed` when
 * the finger moves and `ended` when it lifts.
 */
declare class UILongPressGestureRecognizer extends UIGestureRecognizer {
  constructor();
  /** How long it must be held, in **seconds**. Defaults to 0.5. */
  minimumPressDuration: number;
  /**
   * How far the finger may move before recognition, in points. Defaults to 10. No limit after
   * recognition.
   */
  allowableMovement: number;
  /** How many complete taps must come before the press. Defaults to 0. */
  numberOfTapsRequired: number;
  /** How many fingers it takes. Defaults to 1. */
  numberOfTouchesRequired: number;
}

/**
 * Pan. A continuous gesture: dispatches `began` after a finger goes down and moves a short
 * distance, then `changed` on every move, and `ended` when all fingers lift.
 *
 * The event object is `UIPanGestureRecognizerEvent`, carrying `translation` and `velocity`.
 */
declare class UIPanGestureRecognizer extends UIGestureRecognizer {
  constructor();
  addEventListener<K extends keyof UIPanGestureRecognizerEventMap>(
    type: K,
    callback: ((event: UIPanGestureRecognizerEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof UIPanGestureRecognizerEventMap>(
    type: K,
    callback: ((event: UIPanGestureRecognizerEventMap[K]) => void) | null,
  ): void;
  /** The minimum number of fingers. Defaults to 1. */
  minimumNumberOfTouches: number;
  /** The maximum number of fingers that may be down. Defaults to 4294967295, i.e. no limit. */
  maximumNumberOfTouches: number;
  /**
   * Which kinds of scroll input (mouse wheel, trackpad) it recognizes. Defaults to an empty
   * array: scroll input does not trigger a pan.
   */
  allowedScrollTypesMask: UIScrollTypeMask[];

  /**
   * How far the finger has moved since the start of the gesture, converted to `view`'s coordinate
   * space, in points. Passing `null` as `view` uses the window's coordinate space. `(0, 0)` when
   * no gesture is in progress.
   *
   * Called in a callback, it returns the value at the moment the callback runs. The value at the
   * moment of the event is on the event object's `translation`.
   */
  translationInView(view: UIView | null): CGPoint;
  /**
   * Sets the translation to `translation`; later movement accumulates from this value. Has no
   * effect when no gesture is in progress.
   */
  setTranslation(translation: CGPointLike, options: { inView: UIView | null }): void;
  /**
   * How fast the finger is moving, converted to `view`'s coordinate space, in points per second.
   * Passing `null` as `view` uses the window's coordinate space. `(0, 0)` when no gesture is in
   * progress.
   */
  velocityInView(view: UIView | null): CGPoint;
}

/**
 * Pinch. A continuous gesture with two fingers.
 *
 * The event object is `UIPinchGestureRecognizerEvent`, carrying `scale` and `velocity`.
 */
declare class UIPinchGestureRecognizer extends UIGestureRecognizer {
  constructor();
  addEventListener<K extends keyof UIPinchGestureRecognizerEventMap>(
    type: K,
    callback: ((event: UIPinchGestureRecognizerEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof UIPinchGestureRecognizerEventMap>(
    type: K,
    callback: ((event: UIPinchGestureRecognizerEventMap[K]) => void) | null,
  ): void;
  /**
   * The distance between the two fingers as a multiple of what it was at the start. Defaults to
   * 1. Writable: if written during the gesture, it continues from the written value.
   */
  scale: number;
  /** How much `scale` changes per second. 0 when no gesture is in progress. */
  readonly velocity: number;
}

/**
 * Rotation. A continuous gesture with two fingers.
 *
 * The event object is `UIRotationGestureRecognizerEvent`, carrying `rotation` and `velocity`.
 */
declare class UIRotationGestureRecognizer extends UIGestureRecognizer {
  constructor();
  addEventListener<K extends keyof UIRotationGestureRecognizerEventMap>(
    type: K,
    callback: ((event: UIRotationGestureRecognizerEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof UIRotationGestureRecognizerEventMap>(
    type: K,
    callback: ((event: UIRotationGestureRecognizerEventMap[K]) => void) | null,
  ): void;
  /**
   * How far it has rotated since the start of the gesture, in **radians**. Defaults to 0. Writable.
   */
  rotation: number;
  /** Rotation speed, in radians per second. 0 when no gesture is in progress. */
  readonly velocity: number;
}

/**
 * Swipe. A discrete gesture: dispatches `ended` once when a finger moves quickly in one of the
 * directions in `direction`.
 */
declare class UISwipeGestureRecognizer extends UIGestureRecognizer {
  constructor();
  /** How many fingers it takes. Defaults to 1. */
  numberOfTouchesRequired: number;
  /**
   * Which directions it recognizes. Defaults to `['right']`.
   *
   * With several directions, the event does not say which one was recognized. To tell directions
   * apart, create one recognizer per direction. It always reads back in the order `right`,
   * `left`, `up`, `down`.
   */
  direction: UISwipeGestureRecognizerDirection[];
}

/**
 * Screen-edge pan. Recognizes only pans that slide in from a screen edge; otherwise the same as
 * `UIPanGestureRecognizer`.
 *
 * Three defaults differ from the parent class: `edges` is an empty array (nothing is recognized
 * unless set), `maximumNumberOfTouches` is 1 and `delaysTouchesBegan` is `true`.
 */
declare class UIScreenEdgePanGestureRecognizer extends UIPanGestureRecognizer {
  constructor();
  /**
   * Which edges it recognizes, relative to the current interface orientation. Defaults to an empty
   * array. It always reads back in the order `top`, `left`, `bottom`, `right`.
   */
  edges: UIRectEdge[];
}
