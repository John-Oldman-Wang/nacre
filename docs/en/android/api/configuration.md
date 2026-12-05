---
type: reference
native: android.content.res.Configuration
status: partial
---

# `Configuration`

**`Configuration`** is an activity's configuration at this moment: the screen orientation, the width and height the activity can use, the pixel density, the font scale, dark mode, and the language and text direction. You get it from the activity's [`configuration`](activity/configuration.md).

The configuration is a set of environment parameters the system gives each activity. It changes when the user rotates the screen, enters split screen, switches dark mode, changes the font size, or changes the language.

**`Configuration` is a snapshot**: reading `activity.configuration` gives the values at that moment, and if the system's configuration changes afterward, this object doesn't. Every read of `activity.configuration` gives a new copy. When the configuration changes, [`configurationchange`](activity/configurationchange-event.md) is dispatched on the activity; read it again in the callback.

A configuration change doesn't recreate the activity: the activity, its content, and the state in JS are all still there, with just one more event.

## Constructor

It can't be created with `new`. `new Configuration()` throws `TypeError: Illegal constructor: Configuration is given by the system`.

## Instance properties

All are read-only. Assigning to any of them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`orientation`](configuration/orientation.md) <small>read-only</small> | The screen orientation: `'portrait'` or `'landscape'` |
| [`screenWidth`](configuration/screenwidth.md) <small>read-only</small> | The width the activity can use, in dp |
| [`screenHeight`](configuration/screenheight.md) <small>read-only</small> | The height the activity can use, in dp |
| [`smallestScreenWidth`](configuration/smallestscreenwidth.md) <small>read-only</small> | The smaller of the widths in the two orientations, in dp |
| [`density`](configuration/density.md) <small>read-only</small> | How many pixels 1 dp is |
| [`fontScale`](configuration/fontscale.md) <small>read-only</small> | The font scale the user set, 1 by default |
| [`isNightModeActive`](configuration/isnightmodeactive.md) <small>read-only</small> | Whether dark mode is on |
| [`locales`](configuration/locales.md) <small>read-only</small> | The user's languages, the most preferred first |
| [`layoutDirection`](configuration/layoutdirection.md) <small>read-only</small> | The text direction: `'ltr'` or `'rtl'` |

The properties are on the prototype, not on the object itself: `Object.keys(configuration)` and `{ ...configuration }` don't get them, so read them directly.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const c = activity.configuration;
  console.log(c.orientation, c.screenWidth, c.screenHeight, c.density, c.fontScale, c.locales.join(','));

  activity.addEventListener('configurationchange', () => {
    console.log('Dark mode', activity.configuration.isNightModeActive);
  });
});
```

**Effect**: On a Pixel 6 (Android 17, language set to Simplified Chinese) held in portrait, the console prints `portrait 411 914 2.625 1 zh-Hans-CN` when the activity is created. After turning on dark mode in the system settings, it prints `Dark mode true`.

## Corresponding Android API

`android.content.res.Configuration`, which on an activity is `activity.getResources().getConfiguration()`. Differences from Java:

| Java | JS |
| --- | --- |
| `screenWidthDp`, `screenHeightDp`, `smallestScreenWidthDp` | `screenWidth`, `screenHeight`, `smallestScreenWidth`; `null` when the system says "undefined" (`*_UNDEFINED`) |
| `densityDpi` (dots per inch) | `density` (how many pixels 1 dp is, equal to `densityDpi / 160`) |
| The integer constants of `orientation` and `getLayoutDirection()` | Strings |
| `getLocales()` (`LocaleList`) | `locales`, an array of strings in BCP 47 form |
| An activity's `onConfigurationChanged(newConfig)` | [`configurationchange`](activity/configurationchange-event.md) on the activity, which doesn't carry the new configuration; read it again in the callback |

The fields of Java's `Configuration` can be changed; here all are read-only.

## See also

- [`activity.configuration`](activity/configuration.md)
- [`configurationchange`](activity/configurationchange-event.md)
- [Handle activities and their lifecycle](../guides/activities.md)
- [Units](units.md)
