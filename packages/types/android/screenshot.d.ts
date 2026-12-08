// Screenshot detection (Android 14 and later): the activity's screenshot event.

interface ActivityEventMap {
  /**
   * The user took a screenshot (the system's way: buttons or the system's UI) while this activity
   * was visible. Dispatched on the next turn, after the screenshot was taken; it cannot be stopped
   * (`activity.isSecure` keeps the activity out of screenshots). Needs the permission
   * `'android.permission.DETECT_SCREEN_CAPTURE'` in `nacre.config.json`; without it, adding a
   * listener logs a warning and the event never comes. Never comes before Android 14.
   */
  'screenshot': Event;
}
