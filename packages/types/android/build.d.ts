// Device information: Build and Build.VERSION, Java's static fields under the same names.
//
// They are constants of the system image: read-only, arrays and objects frozen. Fields that only
// exist from a later Android are missing on older systems.

/** Whether a known issue's fix was backported to this system, for `Build.getBackportedFixStatus`. */
type BackportedFixStatus = 'unknown' | 'fixed' | 'notApplicable' | 'notFixed';

/** One partition with its own fingerprint, from `Build.fingerprintedPartitions`. */
interface BuildPartition {
  /** `'system'`, `'vendor'`, `'odm'`, `'bootimage'`… */
  readonly name: string;
  readonly fingerprint: string;
  /** When it was built, in milliseconds since 1970. */
  readonly buildTimeMillis: number;
}

/** The system version: `Build.VERSION`. */
interface BuildVersion {
  /** The base OS build this one is an update of; empty for the first release. */
  readonly BASE_OS: string;
  /** `'REL'` for a release; the code name for a preview. */
  readonly CODENAME: string;
  /** The build's internal number. */
  readonly INCREMENTAL: string;
  /** 0 for a release; the preview number for a preview. */
  readonly PREVIEW_SDK_INT: number;
  /** The version the user sees, such as `'17'`. */
  readonly RELEASE: string;
  /** `RELEASE` for a release, `CODENAME` for a preview. */
  readonly RELEASE_OR_CODENAME: string;
  /** The API level: 30 is Android 11, 37 is Android 17. */
  readonly SDK_INT: number;
  /** The security patch level, `'YYYY-MM-DD'`. */
  readonly SECURITY_PATCH: string;
  /** The media performance class the device declares (such as 33); 0 when none. Android 12 and later. */
  readonly MEDIA_PERFORMANCE_CLASS?: number;
  /** The version to show the user, previews included. Android 13 and later. */
  readonly RELEASE_OR_PREVIEW_DISPLAY?: string;
  /**
   * The API level with the minor version: `SDK_INT * 100000 + minor` (Android 16 QPR2 is 3600001).
   * Android 16 and later.
   */
  readonly SDK_INT_FULL?: number;
}

/**
 * Device information. Only static fields; `new Build()` is a `TypeError`.
 *
 * ```js
 * console.log(Build.MANUFACTURER, Build.MODEL, Build.VERSION.SDK_INT);
 * ```
 */
declare class Build {
  private constructor();
  static readonly BOARD: string;
  static readonly BOOTLOADER: string;
  /** The brand, such as `'google'`. */
  static readonly BRAND: string;
  /** The industrial design name, such as `'oriole'`. */
  static readonly DEVICE: string;
  /** The build ID shown to the user. */
  static readonly DISPLAY: string;
  /** Identifies this build uniquely. */
  static readonly FINGERPRINT: string;
  static readonly HARDWARE: string;
  static readonly HOST: string;
  static readonly ID: string;
  /** The manufacturer, such as `'Google'`. */
  static readonly MANUFACTURER: string;
  /** The model the user sees, such as `'Pixel 6'`. */
  static readonly MODEL: string;
  static readonly PRODUCT: string;
  /** The ABIs it supports, preferred first, such as `['arm64-v8a']`. Frozen. */
  static readonly SUPPORTED_ABIS: readonly string[];
  /** Frozen. */
  static readonly SUPPORTED_32_BIT_ABIS: readonly string[];
  /** Frozen. */
  static readonly SUPPORTED_64_BIT_ABIS: readonly string[];
  /** Such as `'release-keys'`. */
  static readonly TAGS: string;
  /** When the build was made, in milliseconds since 1970. */
  static readonly TIME: number;
  /** `'user'`, `'userdebug'` or `'eng'`. */
  static readonly TYPE: string;
  /** What a field holds when the value is not known: `'unknown'`. */
  static readonly UNKNOWN: string;
  static readonly USER: string;
  /** Android 12 and later. */
  static readonly ODM_SKU?: string;
  /** Android 12 and later. */
  static readonly SKU?: string;
  /** The maker of the chip (SoC). Android 12 and later. */
  static readonly SOC_MANUFACTURER?: string;
  /** The chip (SoC) model. Android 12 and later. */
  static readonly SOC_MODEL?: string;
  /** Android 17 and later. */
  static readonly STRONGBOX_MANUFACTURER?: string;
  /** Android 17 and later. */
  static readonly STRONGBOX_MODEL?: string;
  /** The system version. */
  static readonly VERSION: BuildVersion;
  /** The partitions that have their own fingerprint. Frozen. */
  static readonly fingerprintedPartitions: readonly BuildPartition[];
  /**
   * The baseband (radio) firmware version; `null` when not known yet (the radio has not started) or
   * there is none. Asked on every read.
   */
  static readonly radioVersion: string | null;
  /**
   * Whether the fix for a known issue (by its id) was backported to this system. Android 16 QPR2
   * (`SDK_INT_FULL` 3600001) and later; missing before that.
   */
  static readonly getBackportedFixStatus?: (id: number) => BackportedFixStatus;
}
