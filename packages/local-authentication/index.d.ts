// Type definitions for @nacrejs/local-authentication: Face ID / Touch ID authentication.
//
// LAContext exists only when this package is installed: without it there is no such global
// class and these types do not exist either, so tsc reports any use, matching what the runtime
// actually provides.
//
// To use it, add one line at the top of the entry file:
//
//     /// <reference types="@nacrejs/local-authentication" />
//
// NSObject used here is a global type declared by @nacrejs/types. This file does not reference
// it itself; see the README of @nacrejs/keychain for why (TypeScript cannot find it when the
// package is linked in). The relationship between the two packages is in peerDependencies.

/**
 * Authentication policy: which ways are allowed to prove "this is the device owner".
 *
 * The two policies for companion devices (Apple Watch) are not exposed.
 */
type LAPolicy =
  /**
   * Biometrics only (Face ID or Touch ID). Fails when nothing is enrolled, biometrics are locked
   * out, or the device does not support it.
   */
  | 'deviceOwnerAuthenticationWithBiometrics'
  /** Biometrics, falling back to the device passcode. Fails when the device has no passcode set. */
  | 'deviceOwnerAuthentication';

/** Which kind of biometrics the device supports. `'opticID'` only appears on Apple Vision Pro. */
type LABiometryType = 'none' | 'touchID' | 'faceID' | 'opticID';

interface LAEvaluatePolicyOptions {
  /**
   * Why authentication is needed, as one sentence shown to the user. Required; must not be an
   * empty string.
   *
   * The Touch ID and passcode screens show it; the Face ID screen usually does not.
   */
  localizedReason: string;
}

/**
 * The `Error` that `evaluatePolicy()` rejects with when authentication does not succeed;
 * `canEvaluatePolicyError()` returns it too.
 *
 * It is an `NSError`: `name` says which kind it is; `code` is the system's raw `LAError` value
 * and `domain` is `'com.apple.LocalAuthentication'`.
 */
interface LAError extends NSError {
  readonly name:
    /** The user could not be authenticated (for example, not recognized after several tries). */
    | 'AuthenticationFailedError'
    /** The user tapped Cancel. */
    | 'UserCancelError'
    /** The user tapped the fallback button (the one titled by `localizedFallbackTitle`). */
    | 'UserFallbackError'
    /** The system interrupted authentication (for example, the app went to the background). */
    | 'SystemCancelError'
    /** The device has no passcode set. */
    | 'PasscodeNotSetError'
    /**
     * Biometrics are unavailable: the device does not support them, or the user has not allowed
     * this app to use Face ID.
     */
    | 'BiometryNotAvailableError'
    /** The device supports biometrics, but the user has not enrolled a face or fingerprint. */
    | 'BiometryNotEnrolledError'
    /**
     * Too many failed attempts; biometrics are locked out until the device passcode is entered
     * once.
     */
    | 'BiometryLockoutError'
    /** Canceled by the app itself: `invalidate()` was called during authentication. */
    | 'AppCancelError'
    /** This `LAContext` has already been `invalidate()`d. */
    | 'InvalidContextError'
    /** Authentication needs to show UI, but `interactionNotAllowed` is `true`. */
    | 'NotInteractiveError'
    /** Anything not listed above. Check `code`. */
    | 'NSError';
}

/**
 * The context of one authentication. Create a new one with `new` for each authentication;
 * settings such as the button titles on the authentication screen belong to this object only.
 */
declare class LAContext extends NSObject {
  constructor();

  /**
   * Which kind of biometrics the device supports. Call {@link canEvaluatePolicy} (or
   * {@link canEvaluatePolicyError}) at least once before reading this property; before that, UIKit
   * / LocalAuthentication may still report `'none'`.
   */
  readonly biometryType: LABiometryType;

  /**
   * Whether this policy can be used to authenticate right now. Returns synchronously and shows
   * no UI.
   *
   * When it returns `false`, ask `canEvaluatePolicyError()` for the reason.
   */
  canEvaluatePolicy(policy: LAPolicy): boolean;

  /**
   * Why this policy cannot be used to authenticate. Returns synchronously and shows no UI.
   *
   * `null` when authentication is possible. Otherwise it **returns** an {@link LAError} (it does
   * not throw). The four common `name`s: `'BiometryNotAvailableError'` (the device does not
   * support it, or the user has not allowed this app to use Face ID), `'BiometryNotEnrolledError'`
   * (nothing enrolled), `'BiometryLockoutError'` (locked out), `'PasscodeNotSetError'` (no
   * passcode set).
   *
   * An unknown policy throws `TypeError`.
   */
  canEvaluatePolicyError(policy: LAPolicy): LAError | null;

  /**
   * Authenticates. The system shows the authentication screen and the promise resolves to `true`
   * once the user passes; otherwise it rejects with an {@link LAError}. It never resolves to
   * `false`.
   *
   * Bad arguments (an unknown policy, no `localizedReason`) throw `TypeError` synchronously
   * instead of rejecting.
   */
  evaluatePolicy(policy: LAPolicy, options: LAEvaluatePolicyOptions): Promise<true>;

  /**
   * Invalidates this object. An authentication in progress ends with `AppCancelError`; any later
   * authentication with it rejects with `InvalidContextError`.
   */
  invalidate(): void;

  /**
   * Title of the fallback button that appears after one failed attempt. `null` uses the system's
   * default title; an empty string hides the button. Defaults to `null`.
   */
  localizedFallbackTitle: string | null;

  /**
   * Title of the cancel button. `null` or an empty string uses the system default. Defaults to
   * `null`.
   */
  localizedCancelTitle: string | null;

  /**
   * In seconds. If the user unlocked the screen with biometrics within this many seconds,
   * authentication succeeds right away without asking again. Defaults to 0 (no reuse). The
   * system honors at most 300 seconds; larger values do not extend it. Must not be negative.
   */
  touchIDAuthenticationAllowableReuseDuration: number;

  /**
   * When `true`, authentication that would need to show UI does not show it and rejects with
   * `NotInteractiveError` instead. Defaults to `false`.
   */
  interactionNotAllowed: boolean;
}
