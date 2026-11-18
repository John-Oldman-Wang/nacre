// iOS native symbols. See the notes in types/ios.d.ts for the rules.
//
// Frosted glass: UIVisualEffectView and the effects it displays.

/**
 * Blur styles.
 *
 * - The fifteen starting with `system` are "materials", from thin to thick: `UltraThin` lets the
 *   most through, `Thick` the least, and `Chrome` is the one system toolbars use. Those without a
 *   suffix follow light and dark mode; those with a `Light` / `Dark` suffix are fixed to light /
 *   dark
 * - `regular` and `prominent` are two early styles; they also follow light and dark mode
 * - `extraLight`, `light` and `dark` are the three earliest; they do not follow light and dark
 *   mode
 */
type UIBlurEffectStyle =
  | 'extraLight' | 'light' | 'dark' | 'regular' | 'prominent'
  | 'systemUltraThinMaterial' | 'systemThinMaterial' | 'systemMaterial'
  | 'systemThickMaterial' | 'systemChromeMaterial'
  | 'systemUltraThinMaterialLight' | 'systemThinMaterialLight' | 'systemMaterialLight'
  | 'systemThickMaterialLight' | 'systemChromeMaterialLight'
  | 'systemUltraThinMaterialDark' | 'systemThinMaterialDark' | 'systemMaterialDark'
  | 'systemThickMaterialDark' | 'systemChromeMaterialDark';

/**
 * Vibrancy styles, chosen by what the content is.
 *
 * - Text: `label`, `secondaryLabel`, `tertiaryLabel`, `quaternaryLabel`, progressively fainter
 * - Filled shapes: `fill`, `secondaryFill`, `tertiaryFill`, progressively fainter
 * - Separators: `separator`
 */
type UIVibrancyEffectStyle =
  | 'label' | 'secondaryLabel' | 'tertiaryLabel' | 'quaternaryLabel'
  | 'fill' | 'secondaryFill' | 'tertiaryFill' | 'separator';

/** Glass styles. `regular` is the standard one, `clear` the transparent one. */
type UIGlassEffectStyle = 'regular' | 'clear';

/**
 * Base class of effects. Cannot be created with `new`; use its subclasses.
 *
 * An effect displays nothing by itself; it becomes visible only when handed to a
 * `UIVisualEffectView`.
 */
declare class UIVisualEffect extends NSObject {
  protected constructor();
  /**
   * For type checking only: keeps objects that are not effects out of `effect`. The runtime has no
   * such member.
   */
  private readonly __visualEffect: void;
}

/**
 * Blur: blurs whatever is behind the view.
 *
 * ```js
 * const blur = UIBlurEffect.effectWithStyle('systemMaterial');
 * const panel = new UIVisualEffectView(blur);
 * ```
 *
 * Immutable. The same object can be used by several views.
 */
declare class UIBlurEffect extends UIVisualEffect {
  private constructor();
  /**
   * For type checking only: keeps other effects out of places that require a blur effect. The
   * runtime has no such member.
   */
  private readonly __blurEffect: void;
  /** Each call returns a new object, even for the same style. */
  static effectWithStyle(style: UIBlurEffectStyle): UIBlurEffect;
}

/**
 * Vibrancy: lets text and icons placed over a blur pick up the colors underneath instead of a
 * flat layer of gray.
 *
 * It is created from a blur effect and used on **another** effect view, which is placed inside
 * the blur view's `contentView`:
 *
 * ```js
 * const blur = UIBlurEffect.effectWithStyle('systemMaterial');
 * const panel = new UIVisualEffectView(blur);
 * const vivid = new UIVisualEffectView(
 *   UIVibrancyEffect.effectForBlurEffect(blur, { style: 'label' }));
 * panel.contentView.addSubview(vivid);
 * vivid.contentView.addSubview(label);   // the text goes in the vibrancy layer's contentView
 * ```
 */
declare class UIVibrancyEffect extends UIVisualEffect {
  private constructor();
  /**
   * `blurEffect` is the effect used by the blur underneath. Without `style` you get the
   * pre-iOS 13 vibrancy; with a `system…Material` blur, give a `style`.
   */
  static effectForBlurEffect(
    blurEffect: UIBlurEffect,
    options?: { style?: UIVibrancyEffectStyle },
  ): UIVibrancyEffect;
}

/**
 * Glass (the new material in iOS 26).
 *
 * ```js
 * const glass = UIGlassEffect.effectWithStyle('regular');
 * glass.tintColor = 'rgba(255, 45, 85, 0.35)';
 * const chip = new UIVisualEffectView(glass);
 * ```
 *
 * **The effect view stores a copy taken at the moment of assignment.** Changing this object
 * after assigning it does not change the view; assign it again. What you read back from the view
 * is also a copy, not the object you wrote.
 */
declare class UIGlassEffect extends UIVisualEffect {
  private constructor();
  static effectWithStyle(style: UIGlassEffectStyle): UIGlassEffect;
  /** Whether the glass reacts when a finger presses on it. Defaults to `false`. */
  isInteractive: boolean;
  /** The color tinting the glass. Defaults to `null` (no tint). Reads back as a string. */
  get tintColor(): string | null;
  set tintColor(value: ColorValue | null);
}

/**
 * Glass container (iOS 26): draws several pieces of glass as one group; pieces close enough to
 * each other merge.
 *
 * To use it, give it to an effect view, then put several effect views using `UIGlassEffect`
 * into that view's `contentView`.
 *
 * As with `UIGlassEffect`, the effect view stores a copy taken at the moment of assignment.
 */
declare class UIGlassContainerEffect extends UIVisualEffect {
  constructor();
  /**
   * How close two pieces of glass must be to start merging, in points. Defaults to 0. Must not be
   * negative.
   */
  spacing: number;
}

/**
 * A view that displays an effect.
 *
 * **Add content to `contentView`, not to the view itself**: adding directly with `addSubview` /
 * `insertSubview` throws `TypeError`:
 *
 * ```js
 * const panel = new UIVisualEffectView(UIBlurEffect.effectWithStyle('systemMaterial'));
 * panel.contentView.addSubview(label);
 * ```
 *
 * It does not clip by default. For rounded corners, set `layer.cornerRadius` and turn on
 * `clipsToBounds`.
 */
declare class UIVisualEffectView extends UIView {
  /** The effect can be omitted and `effect` set later. */
  constructor(effect?: UIVisualEffect | null);
  /**
   * Which effect to display. `null` means no effect.
   *
   * Blur and vibrancy read back as the object you wrote. Glass and glass container read back as a
   * copy, a new object on every read.
   */
  effect: UIVisualEffect | null;
  /**
   * The view that holds the content; its size follows the effect view. It stays the same view when
   * the effect is changed or cleared.
   */
  readonly contentView: UIView;
}
