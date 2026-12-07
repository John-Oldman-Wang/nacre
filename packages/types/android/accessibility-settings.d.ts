// The user's accessibility settings on application.accessibilityManager: the screen reader's focus
// box, audio description, high contrast text.
//
// All read-only; every read asks the system. Members marked optional only exist from a later
// Android, and are missing on older systems.

interface AccessibilityManagerEventMap {
  /** `isAudioDescriptionRequested` changed. Dispatched on the next turn. Android 13 and later. */
  'audiodescriptionrequestedchange': Event;
  /** `isHighContrastTextEnabled` changed. Dispatched on the next turn. Android 16 and later. */
  'highcontrasttextenabledchange': Event;
}

interface AccessibilityManager {
  /** The color of the box the screen reader draws around what it reads. Android 12 and later. */
  readonly accessibilityFocusColor?: string;
  /** How thick that box's line is, in dp. Android 12 and later. */
  readonly accessibilityFocusStrokeWidth?: number;
  /**
   * Whether the user asked for audio description (narration of what is on screen) in videos by
   * default. Changes come with `audiodescriptionrequestedchange`. Android 13 and later.
   */
  readonly isAudioDescriptionRequested?: boolean;
  /**
   * Whether the user turned on high contrast text. Changes come with
   * `highcontrasttextenabledchange`. Android 16 and later.
   */
  readonly isHighContrastTextEnabled?: boolean;
}
