// Type definitions for @nacrejs/app-tracking-transparency.
//
// Tracking authorization (ATTrackingManager) and the advertising identifier (ASIdentifierManager).
// These two classes are not in the core: **without this package installed, these types do not
// exist**, and neither do the two classes on the runtime's global.
//
// To use them, add this line at the top of your entry file:
//
//     /// <reference types="@nacrejs/app-tracking-transparency" />
//
// NSObject used here is a global type declared by @nacrejs/types. This file does not reference it
// itself: an entry file using Nacre already references @nacrejs/types, so all global types are in
// the same program; a triple-slash reference here would make TypeScript fail to find it (TS2688)
// when the package is linked in through file: or a workspace. The relationship between the two
// packages is stated in peerDependencies.

/**
 * The user's answer to "allow this app to track".
 *
 * "Tracking" means linking user or device data collected by this app with data collected by other
 * companies' apps and websites for advertising, or sharing that data with data brokers.
 */
type ATTrackingManagerAuthorizationStatus =
  /**
   * The user has not been asked yet. Calling `requestTrackingAuthorization()` now shows the system
   * prompt.
   */
  | 'notDetermined'
  /**
   * The device is restricted (e.g. parental controls, device management): the system does not let
   * the app ask, and shows no prompt.
   */
  | 'restricted'
  /** The user declined, or turned off "Allow Apps to Request to Track" in system settings. */
  | 'denied'
  /** The user agreed. Only then is `advertisingIdentifier` the real value. */
  | 'authorized';

/**
 * Tracking authorization. All members are on the class; it cannot be constructed with `new`.
 *
 * Before using it, the project's `nacre.config.json` must provide `NSUserTrackingUsageDescription`
 * (the sentence shown in the system prompt); without it, generating the project reports an error.
 *
 * ```js
 * const status = await ATTrackingManager.requestTrackingAuthorization();
 * if (status === 'authorized') {
 *   console.log(ASIdentifierManager.sharedManager().advertisingIdentifier);
 * }
 * ```
 */
declare class ATTrackingManager extends NSObject {
  /** No instances; all members are on the class. */
  private constructor();

  /** The current authorization status. Reading it does not show the prompt. */
  static readonly trackingAuthorizationStatus: ATTrackingManagerAuthorizationStatus;

  /**
   * Ask the user for tracking authorization. Resolves to the authorization status after the user
   * answers.
   *
   * When the status is `'notDetermined'` the system shows the prompt and resolves after the user
   * taps; once the status is settled no prompt is shown and it resolves to the current status right
   * away. An app gets only one chance to show the prompt.
   *
   * Call it while the app is in the foreground and its UI is already showing.
   *
   * Corresponds to ObjC's `+requestTrackingAuthorizationWithCompletionHandler:`.
   */
  static requestTrackingAuthorization(): Promise<ATTrackingManagerAuthorizationStatus>;
}

/**
 * Entry point for the advertising identifier. Cannot be constructed with `new`; use
 * `ASIdentifierManager.sharedManager()`.
 */
declare class ASIdentifierManager extends NSObject {
  private constructor();

  /** The system's single instance. Every call returns the same object. */
  static sharedManager(): ASIdentifierManager;

  /**
   * The advertising identifier: an uppercase UUID string such as
   * `'6D92078A-8246-4BA4-AE5B-76104861E7DC'`. All apps on the same device read the same value.
   *
   * **When the user has not authorized tracking, it is all zeros,
   * `'00000000-0000-0000-0000-000000000000'`**, not `null`. Compare against it before using it as
   * an identifier.
   */
  readonly advertisingIdentifier: string;
}
