// The activity's window: orientation, secure window, brightness, split screen, closing the activity
// and moving it to the back; the system bars (activity.windowInsetsController); keeping the screen
// on (view.keepScreenOn).
//
// After the activity is destroyed its window properties (and those of its WindowInsetsController)
// can still be read and written, with no effect; the actions throw an InvalidStateError
// DOMException.

/**
 * Which way an activity wants the screen, Java's SCREEN_ORIENTATION_*:
 * - `'unspecified'`: the system decides
 * - `'portrait'`, `'landscape'`, `'reversePortrait'`, `'reverseLandscape'`: fixed
 * - `'sensorPortrait'`, `'sensorLandscape'`: either way up, following the sensor
 * - `'sensor'`, `'fullSensor'`: follows the sensor (`'fullSensor'` all four ways)
 * - `'user'`, `'userPortrait'`, `'userLandscape'`, `'fullUser'`: like the above, but respects the
 *   user's rotation lock
 * - `'nosensor'`: ignores the sensor
 * - `'behind'`: the same as the activity below it
 * - `'locked'`: stays as it is now
 */
type ScreenOrientation =
  | 'unspecified'
  | 'landscape'
  | 'portrait'
  | 'user'
  | 'behind'
  | 'sensor'
  | 'nosensor'
  | 'sensorLandscape'
  | 'sensorPortrait'
  | 'reverseLandscape'
  | 'reversePortrait'
  | 'fullSensor'
  | 'userLandscape'
  | 'userPortrait'
  | 'fullUser'
  | 'locked';

/**
 * How hidden system bars come back:
 * - `'default'`: a swipe from the edge brings them back, and they stay
 * - `'showTransientBarsBySwipe'`: a swipe shows them for a moment over the content, then they hide
 *   again
 * - `'showBarsByTouch'`: what Android 11 starts with (any touch brings them back); from Android 12
 *   it acts as `'default'`
 */
type SystemBarsBehavior = 'showBarsByTouch' | 'default' | 'showTransientBarsBySwipe';

/**
 * How the system bars look:
 * - `'lightStatusBars'`, `'lightNavigationBars'`: dark icons, for a light background
 * - `'lightCaptionBars'`, `'transparentCaptionBarBackground'`: the caption bar of a window in
 *   desktop mode. Android 15 and later
 */
type SystemBarsAppearance =
  | 'lightStatusBars'
  | 'lightNavigationBars'
  | 'transparentCaptionBarBackground'
  | 'lightCaptionBars';

/** The bars `hide()` and `show()` take. `'systemBars'` is the status, navigation and caption bars. */
type ControllableInsetsType = 'statusBars' | 'navigationBars' | 'captionBar' | 'systemBars' | 'ime';

/** Shows and hides an activity's system bars and sets how they look. One per activity. */
declare class WindowInsetsController {
  /** Only the runtime provides it; use `activity.windowInsetsController`. */
  private constructor();
  /** Hides these bars. The insets change, with `windowinsetschange` on the activity. */
  hide(types: readonly ControllableInsetsType[]): void;
  /** Shows these bars again. */
  show(types: readonly ControllableInsetsType[]): void;
  /** Defaults to `'default'` (Android 11: `'showBarsByTouch'`). */
  systemBarsBehavior: SystemBarsBehavior;
  /**
   * Reading gives a frozen array. When one name is misspelled, a warning is logged and the whole
   * write has no effect.
   */
  get systemBarsAppearance(): readonly SystemBarsAppearance[];
  set systemBarsAppearance(value: readonly SystemBarsAppearance[]);
}

interface MoveTaskToBackOptions {
  /**
   * `false`: only works when this is the first activity of its task. `true`: works from any
   * activity in the task. Defaults to `false`.
   */
  nonRoot?: boolean;
}

/**
 * Which sound the volume keys change (Java's `AudioManager.STREAM_*`). `'assistant'` only exists
 * from Android 17.
 */
type VolumeControlStream =
  | 'voiceCall'
  | 'system'
  | 'ring'
  | 'music'
  | 'alarm'
  | 'notification'
  | 'dtmf'
  | 'accessibility'
  | 'assistant';

interface ActivityEventMap {
  /** Entered or left split screen; read `activity.isInMultiWindowMode`. Dispatched on the next turn. */
  'multiwindowmodechange': Event;
  /** The activity's window gained focus (`hasWindowFocus` is now `true`). Dispatched on the next turn. */
  'focus': Event;
  /**
   * The activity's window lost focus, for example the notification shade was pulled down
   * (`hasWindowFocus` is now `false`). Dispatched on the next turn.
   */
  'blur': Event;
}

interface Activity {
  /**
   * Which way the activity wants the screen. Only JS changes it, so there is no change event. From
   * Android 16, on large screens (600 dp and wider) the system ignores it. Defaults to
   * `'unspecified'`.
   */
  requestedOrientation: ScreenOrientation;
  /**
   * A secure window: comes out black in screenshots, screen recordings and the recent apps screen.
   * Defaults to `false`.
   */
  isSecure: boolean;
  /**
   * The screen brightness while this activity is in front, 0 (darkest) to 1; outside that is a
   * `RangeError`. `null` follows the system. Defaults to `null`.
   */
  get screenBrightness(): number | null;
  set screenBrightness(value: number | null | undefined);
  /** Whether it is in split screen (or another multi-window mode). Changes come with `multiwindowmodechange`. */
  readonly isInMultiWindowMode: boolean;
  /**
   * Whether its window has focus: `false` while the notification shade is pulled down or a system
   * dialog is over it, even though the activity is still in front. Changes come with `focus` and
   * `blur`.
   */
  readonly hasWindowFocus: boolean;
  /**
   * Which sound the volume keys change while this activity is in front. `null` lets the system
   * decide. Defaults to `null`.
   */
  get volumeControlStream(): VolumeControlStream | null;
  set volumeControlStream(value: VolumeControlStream | null | undefined);
  /**
   * Whether the recent apps screen shows a screenshot of this activity; `false` shows a blank card
   * there, screenshots still work. Defaults to `true`. Android 13 and later: missing before.
   */
  recentsScreenshotEnabled?: boolean;
  /** Shows and hides the system bars. The same object on each read. */
  readonly windowInsetsController: WindowInsetsController;
  /** Tells the system the first screen is complete; the system's startup timing uses it. */
  reportFullyDrawn(): void;
  /** Closes the activity; `activitydestroy` follows. Its task stays in the recent apps. */
  finish(): void;
  /** Closes the activity and removes its task from the recent apps. */
  finishAndRemoveTask(): void;
  /** Moves its task to the back (like going home) without closing it. `true` if it moved. */
  moveTaskToBack(options?: MoveTaskToBackOptions | null): boolean;
}

interface View {
  /** While this view is showing, the screen does not turn off by itself. Defaults to `false`. */
  keepScreenOn: boolean;
}
