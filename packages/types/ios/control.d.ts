// iOS native symbols. See the notes in types/ios.d.ts for the rules.
//
// Controls: views that receive touches and translate them into "control events".

/**
 * The 16 control events. The other 5 aggregate masks (AllTouchEvents and the like) are not
 * exposed: subscribe to one type at a time.
 */
type UIControlEventType =
  | 'touchdown' | 'touchdownrepeat'
  | 'touchdraginside' | 'touchdragoutside' | 'touchdragenter' | 'touchdragexit'
  | 'touchupinside' | 'touchupoutside' | 'touchcancel'
  | 'change'
  | 'click'
  | 'menuaction'
  | 'focus' | 'input' | 'blur' | 'return';

/** Control states. A bitmask, so it reads as an array; `['normal']` when none is set. */
type UIControlStateName =
  | 'normal' | 'highlighted' | 'disabled' | 'selected' | 'focused';

type UIControlContentHorizontalAlignment =
  | 'center' | 'left' | 'right' | 'fill' | 'leading' | 'trailing';

type UIControlContentVerticalAlignment = 'center' | 'top' | 'bottom' | 'fill';

/**
 * The button's appearance type. plain is tvOS-only and roundedRect is an alias of system; neither
 * is included.
 */
type UIButtonType =
  | 'custom' | 'system'
  | 'detailDisclosure' | 'infoLight' | 'infoDark' | 'contactAdd' | 'close';

/** The button's semantic role, which affects the colors the system gives it. */
type UIButtonRole = 'normal' | 'primary' | 'cancel' | 'destructive';

/**
 * A view that receives touches. Buttons, switches, sliders and text fields are all subclasses.
 *
 * Of iOS's four event mechanisms, it is the only one that is **registered directly**: it does not
 * go through the responder chain and is not affected by gesture preemption, so it is the closest
 * to `addEventListener`.
 */
/**
 * The data carried by touch control events (the nine `touch*` events).
 *
 * ```js
 * button.addEventListener('touchupinside', (e) => {
 *   const { location, tapCount } = e;
 * });
 * ```
 *
 * **Only those nine `touch*` events have these fields.** Text events such as `input`, and
 * `change` / `click` / `menuaction`, do not: the last three have no fixed relation to a touch
 * (code changing `slider.value` also fires them), and what is uncertain is not promised. This is
 * how the Web does it: `clientX` is on `MouseEvent`, and `KeyboardEvent` has no such field at
 * all.
 */
declare class UIControlTouchEvent extends Event {
  constructor(type: string, init?: EventInit & Partial<Pick<UIControlTouchEvent, 'location' | 'tapCount'>>);
  /**
   * The touch location in **this control's own coordinate space**.
   *
   * On the `sendActionsForControlEvents()` path there is no real touch, and it is `null`: not
   * `(0, 0)`, which is a valid coordinate and could not be told apart from "no touch".
   */
  readonly location: CGPoint | null;
  /** The tap count. 0 when there is no real touch. */
  readonly tapCount: number;
}

/** The event object for each event name on a control. */
interface UIControlEventMap extends UIViewEventMap {
  'touchdown': UIControlTouchEvent;
  'touchdownrepeat': UIControlTouchEvent;
  'touchdraginside': UIControlTouchEvent;
  'touchdragoutside': UIControlTouchEvent;
  'touchdragenter': UIControlTouchEvent;
  'touchdragexit': UIControlTouchEvent;
  'touchupinside': UIControlTouchEvent;
  'touchupoutside': UIControlTouchEvent;
  'touchcancel': UIControlTouchEvent;
  'change': Event;
  'click': Event;
  'menuaction': Event;
  'focus': Event;
  'input': Event;
  'blur': Event;
  'return': Event;
}

declare class UIControl extends UIView {
  constructor();

  /**
   * When off, it receives no touches, and subclasses also draw it grayed out. Defaults to `true`.
   */
  isEnabled: boolean;
  /** For the app's own use; UIKit never changes it. Defaults to `false`. */
  isSelected: boolean;
  /** UIKit sets it automatically when a finger goes down and clears it on lift. */
  isHighlighted: boolean;
  /** Composed from the three above. A bitmask, so it is an array; `['normal']` when none is set. */
  readonly state: readonly UIControlStateName[];
  /** Only meaningful while tracking a touch. */
  readonly isTracking: boolean;
  readonly isTouchInside: boolean;

  contentHorizontalAlignment: UIControlContentHorizontalAlignment;
  contentVerticalAlignment: UIControlContentVerticalAlignment;

  /**
   * Triggers events actively; several at once are allowed.
   *
   * `dispatchEvent` **does not** take this path: it has `EventTarget` semantics and dispatches
   * only to JS listeners, without making the native side think the user tapped.
   */
  sendActionsForControlEvents(types: readonly UIControlEventType[]): void;

  /**
   * Event names can only be those in the map: a typo is reported by type checking. The runtime
   * does not reject unknown names; it treats them as custom events (received only when you
   * `dispatchEvent` them yourself).
   */
  addEventListener<K extends keyof UIControlEventMap>(
    type: K,
    callback: ((event: UIControlEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof UIControlEventMap>(
    type: K,
    callback: ((event: UIControlEventMap[K]) => void) | null,
  ): void;
}

/**
 * A button. Title, color and image are all set **per state**: the same button can differ in
 * `normal` / `highlighted` / `disabled`.
 *
 * `new UIButton()` gives a `custom` button (which draws nothing); for the system look use
 * `UIButton.buttonWithType('system')`.
 */
declare class UIButton extends UIControl {
  constructor();
  static buttonWithType(type: UIButtonType): UIButton;

  readonly buttonType: UIButtonType;
  role: UIButtonRole;

  /**
   * `forState` is an **array** of states, the same shape that `control.state` reads as.
   * Usually set only `['normal']`; other states fall back to it when not set. Throws when
   * `forState` is missing.
   */
  setTitle(title: string | null, options: { forState: readonly UIControlStateName[] }): void;
  setTitleColor(
    color: ColorValue | null,
    options: { forState: readonly UIControlStateName[] },
  ): void;
  setImage(image: UIImage | null, options: { forState: readonly UIControlStateName[] }): void;
  setBackgroundImage(
    image: UIImage | null,
    options: { forState: readonly UIControlStateName[] },
  ): void;

  /** The getter side **accepts only a single state**; that is UIKit's rule. */
  titleForState(state: UIControlStateName): string | null;
  titleColorForState(state: UIControlStateName): string | null;
  imageForState(state: UIControlStateName): UIImage | null;
  backgroundImageForState(state: UIControlStateName): UIImage | null;

  /** The ones actually used in the current state. */
  readonly currentTitle: string | null;
  readonly currentTitleColor: string;
  readonly currentImage: UIImage | null;
  readonly currentBackgroundImage: UIImage | null;

  /**
   * The two subviews that draw the title and the image. Font, number of lines and the like are set
   * through them.
   */
  readonly titleLabel: UILabel | null;
  readonly imageView: UIImageView | null;
}

/**
 * The common part of an "item" on a navigation bar / toolbar. An abstract base class; cannot be
 * constructed.
 */
declare class UIBarItem extends NSObject {
  protected constructor();
  title: string | null;
  image: UIImage | null;
  isEnabled: boolean;
  tag: number;
}

/** The event object for each event name on a navigation bar button. */
interface UIBarButtonItemEventMap {
  'click': Event;
}

/**
 * A button on a navigation bar. **It is neither a `UIView` nor a `UIControl`**: it is a
 * descriptor object that UIKit draws from.
 *
 * ```js
 * const save = new UIBarButtonItem({ title: 'Save', style: 'prominent' });
 * save.addEventListener('click', () => submit());
 * page.navigationItem.rightBarButtonItems = [save];
 * ```
 *
 * `systemItem` can only be given at construction (ObjC has no matching writable property), so it
 * is a **class method**; `title` / `style` and the like can be set as properties after
 * construction.
 */
declare class UIBarButtonItem extends UIBarItem {
  constructor(options?: {
    title?: string;
    image?: UIImage;
    style?: UIBarButtonItemStyle;
    isEnabled?: boolean;
    /** Puts a view of your own inside, equivalent to `initWithCustomView:` */
    customView?: UIView;
  });

  /** The twenty-odd items preset by the system. */
  static systemItem(name: UIBarButtonSystemItem): UIBarButtonItem;
  /** Flexible blank space, as a spacer. */
  static flexibleSpace(): UIBarButtonItem;
  /** Fixed-width blank space, as a spacer. */
  static fixedSpace(width: number): UIBarButtonItem;

  /** Defaults to `'plain'`. Writing `'done'` reads back as `'prominent'`. */
  style: UIBarButtonItemStyle;
  /** Defaults to `0`; only meaningful for fixed-width items. */
  width: number;
  isHidden: boolean;
  customView: UIView | null;

  addEventListener<K extends keyof UIBarButtonItemEventMap>(
    type: K,
    callback: ((event: UIBarButtonItemEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  /**
   * Other names are treated as custom events: `dispatchEvent` is a public API, so JS can dispatch
   * its own events.
   */
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof UIBarButtonItemEventMap>(
    type: K,
    callback: ((event: UIBarButtonItemEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}
