// iOS native symbols. See the notes in types/ios.d.ts for the rules.
//
// Device information.

/** The kind of interface. `'phone'` on iPhone. */
type UIUserInterfaceIdiom =
  | 'unspecified' | 'phone' | 'pad' | 'tv' | 'carPlay' | 'mac' | 'vision';

/**
 * This device. Cannot be created with `new`; use `UIDevice.currentDevice`.
 *
 * For now it only has a few pieces of information that never change, all read-only. Battery,
 * device orientation and proximity sensing are not there yet.
 */
declare class UIDevice extends NSObject {
  private constructor();
  static readonly currentDevice: UIDevice;

  /**
   * The device's name. **The name the user gave it in Settings is not available** (since
   * iOS 16). On a real device it equals `model`; on the simulator it is the simulator's name,
   * such as `'iPhone Air'`.
   */
  readonly name: string;
  /** The kind of device, such as `'iPhone'`. Not the specific model. */
  readonly model: string;
  /** The localized form of `model`. */
  readonly localizedModel: string;
  /** The operating system's name, such as `'iOS'`. */
  readonly systemName: string;
  /**
   * The operating system's version, as a string, such as `'26.1'`.
   *
   * Split it and convert to numbers before comparing: compared as strings, `'9.0' > '26.0'`.
   */
  readonly systemVersion: string;
  readonly userInterfaceIdiom: UIUserInterfaceIdiom;
  /**
   * An identifier shared by all of one developer's apps on this device, as a UUID string.
   *
   * It changes if all of this developer's apps are uninstalled and then reinstalled. It reads as
   * `null` after a reboot until the device is first unlocked.
   */
  readonly identifierForVendor: string | null;
}
