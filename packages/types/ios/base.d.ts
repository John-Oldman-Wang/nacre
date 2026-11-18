// iOS native symbols. See the notes in types/ios.d.ts for the rules.
//
// The root of the inheritance chain.

// ---------------------------------------------------------------------------
// Base class
// ---------------------------------------------------------------------------

/**
 * The ObjC root class, and therefore the root of every native class here.
 *
 * It extends EventTarget: native objects firing events is the norm, so this lives in the base
 * class instead of every class inventing its own callbacks.
 */
declare class NSObject extends EventTarget {
  /**
   * protected rather than private: it cannot be constructed itself, but native subclasses must be
   * able to call super().
   */
  protected constructor();
}

declare class UIResponder extends NSObject {
  protected constructor();

  /**
   * Becomes the first responder: this is how a text field brings up the keyboard.
   *
   * Returns whether it succeeded: the system may refuse (for example, when the view is not on
   * screen yet), so do not ignore the return value.
   */
  becomeFirstResponder(): boolean;
  resignFirstResponder(): boolean;
  readonly isFirstResponder: boolean;
  readonly canBecomeFirstResponder: boolean;
}
