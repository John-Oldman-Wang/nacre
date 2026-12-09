// Biometric authentication: application.biometricManager (BiometricManager) and BiometricPrompt,
// the system's dialog that asks for a fingerprint, the face or the screen lock.
//
// Every call that talks to the system needs android.permission.USE_BIOMETRIC in "permissions" in
// nacre.config.json; without it the call throws a TypeError saying so. It is a normal permission:
// nothing to ask the user for.

/**
 * A way to authenticate: `'biometricStrong'` (a fingerprint or face the system rates as strong),
 * `'biometricWeak'` (any biometric, strong or weak), `'deviceCredential'` (the screen lock's PIN,
 * pattern or password), `'identityCheck'` (Android 16 and later: the stricter check the system
 * asks for away from trusted places).
 */
type BiometricAuthenticator = 'biometricStrong' | 'biometricWeak' | 'deviceCredential' | 'identityCheck';

/**
 * Whether the authenticators can be used now: `'success'`, or why not. Java's
 * `BIOMETRIC_SUCCESS` / `BIOMETRIC_ERROR_…` in camel case. `'errorIdentityCheckNotActive'` and
 * `'errorNotEnabledForApps'` come from Android 16; `'errorUnknown'` is a code newer than the
 * runtime.
 */
type BiometricStatus =
  | 'success'
  | 'errorHwUnavailable'
  | 'errorNoneEnrolled'
  | 'errorNoHardware'
  | 'errorSecurityUpdateRequired'
  | 'errorIdentityCheckNotActive'
  | 'errorNotEnabledForApps'
  | 'errorUnknown';

/** What the system calls a set of authenticators, for the App's own button or settings entry. */
interface BiometricStrings {
  /** A button that starts the authentication ("Use fingerprint"). */
  readonly buttonLabel: string | null;
  /** A line asking the user to authenticate. */
  readonly promptMessage: string | null;
  /** A settings entry that turns it on in the App. */
  readonly settingName: string | null;
}

/** Biometric authentication on this device. There is one; use `application.biometricManager`. */
declare class BiometricManager extends EventTarget {
  /** Only the runtime provides it; use `application.biometricManager`. */
  private constructor();
  /**
   * Whether these authenticators can be used now. Asks the system on every call: there is no
   * event when the user enrolls or removes a fingerprint, so ask again when it matters (on the
   * activity's `resume`, say).
   *
   * Throws a `TypeError` when `authenticators` is not an array of names (a string does not count)
   * or a name is unknown, a `RangeError` when it is empty.
   */
  canAuthenticate(authenticators: Iterable<BiometricAuthenticator>): BiometricStatus;
  /**
   * What the system calls these authenticators. Frozen. Android 12 and later; missing on Android
   * 11. Throws like `canAuthenticate()`.
   */
  getStrings?(authenticators: Iterable<BiometricAuthenticator>): BiometricStrings;
  /**
   * When the user last authenticated with these, in milliseconds on the `performance.now()` clock
   * (negative when it was before the runtime started), or `null` when never. Only
   * `'biometricStrong'` and `'deviceCredential'` are accepted; anything else is a `TypeError`.
   * Android 15 and later; missing on older systems.
   */
  getLastAuthenticationTime?(authenticators: Iterable<'biometricStrong' | 'deviceCredential'>): number | null;
}

interface Application {
  /** Biometric authentication. The same object on each read. */
  readonly biometricManager: BiometricManager;
}

/** One hint while the sensor reads, Java's `BIOMETRIC_ACQUIRED_…` in camel case. */
type BiometricHelpCode =
  | 'acquiredGood'
  | 'acquiredPartial'
  | 'acquiredInsufficient'
  | 'acquiredImagerDirty'
  | 'acquiredTooSlow'
  | 'acquiredTooFast'
  | 'acquiredVendor';

interface BiometricHelpEventInit extends EventInit {
  /** Required. */
  helpCode: BiometricHelpCode;
  helpString?: string;
}

/** A hint while the sensor reads: what the system tells the user to do. */
declare class BiometricHelpEvent extends Event {
  /** `init.helpCode` is required, otherwise `TypeError`. */
  constructor(type: string, init: BiometricHelpEventInit);
  /** What happened. A hint newer than the runtime is `'acquiredVendor'`. */
  readonly helpCode: BiometricHelpCode;
  /** The system's words for it, in the user's language. Defaults to `''`. */
  readonly helpString: string;
}

/** The event object for each event name on a prompt. */
interface BiometricPromptEventMap {
  /** One try was not recognized; the dialog is still up. Dispatched on the next turn. */
  'authenticationfailed': Event;
  /** A hint while the sensor reads. Dispatched on the next turn. */
  'authenticationhelp': BiometricHelpEvent;
}

interface BiometricPromptOptions {
  /** The dialog's title. Required and not empty, otherwise `TypeError`. */
  title: string;
  /** A line under the title. Defaults to `null`. */
  subtitle?: string | null;
  /** A longer explanation. Defaults to `null`. */
  description?: string | null;
  /**
   * The button that closes the dialog. Required and not empty unless `allowedAuthenticators` has
   * `'deviceCredential'`; with it, it cannot be given (the screen lock has its own way out). Both
   * are `TypeError`.
   */
  negativeButtonText?: string | null;
  /** Defaults to `['biometricWeak']`. Empty is a `RangeError`, an unknown name a `TypeError`. */
  allowedAuthenticators?: Iterable<BiometricAuthenticator>;
  /**
   * Whether a passive method (the face) needs one more tap to confirm after it succeeds. Defaults
   * to `true`.
   */
  isConfirmationRequired?: boolean;
}

/** What an authentication fulfills with. Frozen. */
interface BiometricAuthenticationResult {
  /** How the user authenticated. */
  readonly authenticationType: 'biometric' | 'deviceCredential';
}

/**
 * The `cause` of an authentication's rejection: `name` is `'BiometricPromptError'`, `message` is
 * the system's words.
 */
interface BiometricPromptError extends Error {
  /**
   * Java's error code without `BIOMETRIC_ERROR_` in camel case, `'negativeButton'` for the
   * negative button, `'unknown'` for a code newer than the runtime.
   */
  readonly code:
    | 'userCanceled' | 'negativeButton' | 'lockout' | 'lockoutPermanent'
    | 'canceled' | 'timeout'
    | 'hwUnavailable' | 'hwNotPresent' | 'noBiometrics' | 'noDeviceCredential'
    | 'securityUpdateRequired' | 'identityCheckNotActive' | 'notEnabledForApps'
    | 'unableToProcess' | 'noSpace' | 'vendor' | 'unknown';
}

/**
 * The system's authentication dialog. Holds its options; nothing is shown until `authenticate()`.
 *
 * ```js
 * const prompt = new BiometricPrompt({ title: 'Sign in', negativeButtonText: 'Use password' });
 * const { authenticationType } = await prompt.authenticate(activity);
 * ```
 */
declare class BiometricPrompt extends EventTarget {
  constructor(options: BiometricPromptOptions);
  readonly title: string;
  readonly subtitle: string | null;
  readonly description: string | null;
  /** `null` when `'deviceCredential'` is allowed. */
  readonly negativeButtonText: string | null;
  /** Frozen; each name once. */
  readonly allowedAuthenticators: readonly BiometricAuthenticator[];
  readonly isConfirmationRequired: boolean;
  /**
   * Shows the dialog over `activity`. Fulfills when the user authenticated.
   *
   * Throws on the spot: a `TypeError` when `activity` is not an `Activity` or the manifest does not
   * declare `USE_BIOMETRIC`, an `InvalidStateError` `DOMException` when the activity is destroyed
   * or this prompt's dialog is already up.
   *
   * Rejects with a `DOMException` whose `cause` is a {@link BiometricPromptError}:
   * `NotAllowedError` (the user cancelled, pressed the negative button, or is locked out),
   * `AbortError` (the system cancelled: the App left the front, the activity was destroyed),
   * `TimeoutError`, `NotSupportedError` (nothing enrolled, no hardware…), `UnknownError`. An
   * aborted `signal` closes the dialog and rejects with `signal.reason`.
   */
  authenticate(activity: Activity, options?: { signal?: AbortSignal }): Promise<BiometricAuthenticationResult>;

  addEventListener<K extends keyof BiometricPromptEventMap>(
    type: K,
    callback: ((event: BiometricPromptEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  /** Custom events: names the runtime does not know are JS's own events, dispatched with `dispatchEvent`. */
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof BiometricPromptEventMap>(
    type: K,
    callback: ((event: BiometricPromptEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}
