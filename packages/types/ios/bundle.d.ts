// App bundles: NSBundle. The bundle's path, finding resources by name, Info.plist, and the
// languages the app supports and uses.
// To read the project's own assets/ in the bundle, application.fileSystem.assets is more
// direct.

/**
 * A bundle: a directory on disk holding code and resources. Get the app's own bundle from
 * `NSBundle.mainBundle`.
 *
 * ```js
 * const path = NSBundle.mainBundle.pathForResource('data', { ofType: 'json', inDirectory: 'JS/assets' });
 * ```
 */
declare class NSBundle extends NSObject {
  private constructor();

  /** The app's own bundle. Every read returns the same object. */
  static readonly mainBundle: NSBundle;
  /** Gets a bundle by its directory path. `null` when the path is not a bundle. */
  static bundleWithPath(path: string): NSBundle | null;
  /** Gets an already loaded bundle by its bundle identifier. `null` when there is none. */
  static bundleWithIdentifier(identifier: string): NSBundle | null;
  /**
   * Picks, from a list of languages, the ones that best match the user's preferences, best match
   * first. Without `forPreferences`, uses the user's preferences in system Settings.
   */
  static preferredLocalizationsFromArray(
    localizationsArray: readonly string[],
    options?: { forPreferences?: readonly string[] | null },
  ): string[];

  /** The bundle's absolute path. */
  readonly bundlePath: string;
  /** The absolute path of the resources directory. In the app's bundle it equals `bundlePath`. */
  readonly resourcePath: string | null;
  /** The bundle identifier, such as `com.example.shop`. */
  readonly bundleIdentifier: string | null;
  /** The bundle's Info.plist. */
  readonly infoDictionary: Record<string, unknown> | null;
  /** The Info.plist entries translated into the language the app is using. */
  readonly localizedInfoDictionary: Record<string, unknown> | null;
  /** Every language the bundle supports. */
  readonly localizations: readonly string[];
  /**
   * Of the bundle's languages, the ones actually in use this time, best match for the user's
   * preferences first.
   */
  readonly preferredLocalizations: readonly string[];
  /** The language used during development. */
  readonly developmentLocalization: string | null;

  /**
   * The value of an Info.plist key, preferring the translation for the language the app is using.
   * `null` when the key is absent.
   */
  objectForInfoDictionaryKey(key: string): unknown;

  /**
   * Finds the absolute path of a resource by name; `null` when not found. `inDirectory` is
   * relative to the bundle root. The name may include the extension, in which case `ofType` is
   * not needed.
   */
  pathForResource(
    name: string | null,
    options?: { ofType?: string | null; inDirectory?: string | null; forLocalization?: string | null },
  ): string | null;
  /** The absolute paths of all resources with one extension. */
  pathsForResourcesOfType(
    ext: string | null,
    options?: { inDirectory?: string | null; forLocalization?: string | null },
  ): string[];

  /**
   * The translation of a key in one of the bundle's `.strings` tables. When the key is absent,
   * returns `value`; when `value` is omitted or empty, returns the key itself.
   * `table` is the table's name, `Localizable` when omitted. `localizations` specifies which
   * languages to look in.
   */
  localizedStringForKey(
    key: string,
    options?: { value?: string | null; table?: string | null; localizations?: readonly string[] },
  ): string;
  /** Like `localizedStringForKey`, but Markdown in the translation becomes an attributed string. */
  localizedAttributedStringForKey(
    key: string,
    options?: { value?: string | null; table?: string | null },
  ): NSAttributedString;
}
