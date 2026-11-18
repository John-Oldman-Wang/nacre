// iOS native symbols. See the notes in types/ios.d.ts for the rules.
//
// Haptic feedback: making the phone vibrate briefly.

/**
 * The strength of an impact. The first three go from light to heavy; `soft` is dull, `rigid` is
 * crisp.
 */
type UIImpactFeedbackStyle = 'light' | 'medium' | 'heavy' | 'soft' | 'rigid';

/** The type of notification. The three have different vibration patterns. */
type UINotificationFeedbackType = 'success' | 'warning' | 'error';

/**
 * Base class of haptic feedback. Cannot be created with `new` or used directly; use its three
 * subclasses.
 *
 * None of the three subclasses **has a constructor**; there are only factory methods bound to a
 * view.
 */
declare class UIFeedbackGenerator extends NSObject {
  protected constructor();
  /**
   * Gets the haptic engine ready in advance. Call it when feedback is about to be triggered (for
   * example, when a finger goes down) for less latency when it actually fires. It works without
   * this call too.
   */
  prepare(): void;
}

/**
 * Impact: a button pressed, something snapping into place, a drag hitting a boundary.
 *
 * ```js
 * const tick = UIImpactFeedbackGenerator.feedbackGeneratorWithStyle('medium', { forView: button });
 * button.addEventListener('touchdown', () => tick.impactOccurred());
 * ```
 */
declare class UIImpactFeedbackGenerator extends UIFeedbackGenerator {
  private constructor();
  static feedbackGeneratorWithStyle(
    style: UIImpactFeedbackStyle,
    options: { forView: UIView },
  ): UIImpactFeedbackGenerator;
  /** Vibrates once, with the strength given at creation. */
  impactOccurred(): void;
  /** Vibrates once. `intensity` is a ratio between 0 and 1; 1 is full strength for this style. */
  impactOccurredWithIntensity(intensity: number): void;
}

/**
 * The selection changed: a picker wheel moving one notch, a slider passing a tick mark. A very
 * light tap.
 */
declare class UISelectionFeedbackGenerator extends UIFeedbackGenerator {
  private constructor();
  static feedbackGeneratorForView(view: UIView): UISelectionFeedbackGenerator;
  selectionChanged(): void;
}

/** Notification: something succeeded, needs attention, or failed. */
declare class UINotificationFeedbackGenerator extends UIFeedbackGenerator {
  private constructor();
  static feedbackGeneratorForView(view: UIView): UINotificationFeedbackGenerator;
  notificationOccurred(type: UINotificationFeedbackType): void;
}
