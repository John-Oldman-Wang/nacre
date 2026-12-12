// System share sheet: activity.canShare() and activity.share() with text, URL, and
// FileProvider-backed local files.

/** A local file to share from one of the app's shareable sandbox directories. */
interface ShareFile {
  /** Absolute path inside `files`, `cache`, external files, or external cache. */
  path: string;
  /** Explicit MIME type. When omitted, inferred from `name` or `path` (`'application/octet-stream'` fallback). */
  mimeType?: string;
  /** Display name exposed through `FileProvider` (`OpenableColumns.DISPLAY_NAME`). */
  name?: string;
}

/** Options passed to `activity.canShare()` and `activity.share()`. */
interface ShareOptions {
  /** Plain text to share. Combined with `url` when both are provided. */
  text?: string;
  /** URL string to share (`EXTRA_TEXT`). */
  url?: string;
  /** Preview title shown by the Android 10+ Sharesheet (`Intent.EXTRA_TITLE`). */
  title?: string;
  /** Subject line for target apps such as email (`Intent.EXTRA_SUBJECT`). */
  subject?: string;
  /** Title for the chooser dialog (`Intent.createChooser`). */
  chooserTitle?: string;
  /** Local files (paths or `ShareFile` objects) shared via `ShareFileProvider` `content://` URIs. */
  files?: readonly (string | ShareFile)[];
}

/** Result of `activity.share()`. */
interface ShareResult {
  /**
   * `true` when the user selected a target in the chooser (`IntentSender` fired); `false` when the
   * user backed out without selecting a target. Android does not report whether the target app
   * completed or cancelled after receiving the intent.
   */
  readonly completed: boolean;
  /**
   * Flattened `ComponentName` of the chosen target (e.g. `'com.example/.ShareActivity'`), or
   * `null` when unavailable or cancelled.
   */
  readonly target?: string | null;
}

interface Activity {
  /**
   * Whether `options` can be shared on this activity without launching the chooser. Throws a
   * `TypeError` when `options` is missing or invalid. Returns `false` when none of `text`, `url`,
   * or non-empty `files` are provided, when the activity is destroyed, or when any file is missing,
   * is a directory, or lies outside the app's shareable sandbox roots.
   */
  canShare(options: ShareOptions): boolean;
  /**
   * Opens the Android system share sheet (`Intent.createChooser`) for text, URL, and/or local files
   * backed by `ShareFileProvider`. Rejects with `TypeError` for invalid options or empty content,
   * `InvalidStateError` when the activity is destroyed, not resumed, or already showing a share
   * sheet, `NotFoundError` when a file does not exist, `InvalidAccessError` when a file is a
   * directory or outside shareable sandbox roots, or `AbortError` if the activity is destroyed
   * before sharing settles.
   */
  share(options: ShareOptions): Promise<ShareResult>;
}
