// Autofill: what a password manager or another autofill service needs to recognize a form. View's
// autofillHints and importantForAutofill, and activity.autofillManager.
//
// The page stack is made of views in JS, so the system never sees a login page finish: call
// autofillManager.commit() after a successful sign-in, so that the service offers to save the
// password.

/**
 * What a field holds, for the autofill service. Android's own names are listed; a service may
 * also understand others, and any non-empty string is accepted.
 */
type AutofillHint =
  | 'username'
  | 'password'
  | 'emailAddress'
  | 'name'
  | 'phone'
  | 'postalAddress'
  | 'postalCode'
  | 'creditCardNumber'
  | 'creditCardSecurityCode'
  | 'creditCardExpirationDate'
  | 'creditCardExpirationDay'
  | 'creditCardExpirationMonth'
  | 'creditCardExpirationYear'
  | (string & {});

/**
 * Whether the autofill service looks at a view:
 * - `'auto'`: Android decides (text fields yes, layouts no)
 * - `'yes'` / `'no'`: this view, its children still decide for themselves
 * - `'yesExcludeDescendants'` / `'noExcludeDescendants'`: this view, and none of its children
 */
type ImportantForAutofill = 'auto' | 'yes' | 'no' | 'yesExcludeDescendants' | 'noExcludeDescendants';

interface View {
  /**
   * What the view holds, for the autofill service. Defaults to `[]` (no hints). Read back as a
   * frozen copy. Not a list, or an empty string in it, throws a `TypeError`.
   */
  autofillHints: readonly AutofillHint[];
  /** Whether the autofill service looks at this view. Defaults to `'auto'`. */
  importantForAutofill: ImportantForAutofill;
}

/**
 * The autofill session of one activity: `activity.autofillManager`. Cannot be constructed. There is
 * no change event for the three read-only values (Android has none); read them again on `resume`.
 */
declare class AutofillManager {
  private constructor();
  /** Autofill is on for this App: a service is chosen and this App is not excluded. */
  readonly isEnabled: boolean;
  /**
   * This App itself provides the autofill service the user chose. An ordinary App reads `false`
   * even when the user has a password manager on: use `isEnabled` for that.
   */
  readonly hasEnabledAutofillServices: boolean;
  /** The device supports autofill at all. */
  readonly isAutofillSupported: boolean;
  /**
   * Ends the session as done (a successful sign-in): the service may now offer to save what was
   * typed. Throws an `InvalidStateError` `DOMException` once the activity is destroyed.
   */
  commit(): void;
  /**
   * Ends the session without saving. Throws an `InvalidStateError` `DOMException` once the activity
   * is destroyed.
   */
  cancel(): void;
  /**
   * Shows the service's suggestions for `view` now, as if the user had asked. Throws an
   * `InvalidStateError` `DOMException` when `view` is not attached to this activity, or the activity
   * is destroyed.
   */
  requestAutofill(view: View): void;
}

interface Activity {
  /** This activity's autofill session. The same object every time. */
  readonly autofillManager: AutofillManager;
}
