---
type: reference
native: "android.view.accessibility.AccessibilityManager#isAudioDescriptionRequested"
---

# `AccessibilityManager`: `isAudioDescriptionRequested` property

The read-only **`isAudioDescriptionRequested`** property says whether the user asked for videos to come with audio description by default. Audio description is an extra narration track in a video that tells what happens on the screen, for users who can't see the screen well. The user turns it on in the system's Settings → Accessibility → Audio description.

When an app that plays video has a track with audio description, it plays that track by default while this property is `true`.

> **Note**: This property only exists from Android 13. On Android 11 and 12 it is missing; check `'isAudioDescriptionRequested' in manager` before using it.

## Value

A boolean.

- Readable: yes. Every read asks the system for the current value.
- Writable: no. Assigning to it throws `TypeError`.
- `true`: the user turned on audio description.
- `false`: it is off.
- When the user changes the setting, [`audiodescriptionrequestedchange`](audiodescriptionrequestedchange-event.md) is dispatched.
- Verified on a Pixel 6 (Android 17): it reads `false` while the setting is off; after turning it on in Settings it reads `true`, and after turning it off it is `false` again.

## Examples

```js
const manager = application.accessibilityManager;

function pickTrack() {
  const wanted = 'isAudioDescriptionRequested' in manager && manager.isAudioDescriptionRequested === true;
  console.log(wanted ? 'Play the track with audio description' : 'Play the regular track');
}

pickTrack();
manager.addEventListener('audiodescriptionrequestedchange', pickTrack);
```

**Effect**

- The console first prints once for the current setting.
- From Android 13, when the user turns audio description on or off in Settings, it prints again. On Android 11 and 12 it prints only the first `Play the regular track`.

## Corresponding Android API

`AccessibilityManager.isAudioDescriptionRequested()`, turned into a read-only property.

## See also

- [`audiodescriptionrequestedchange`](audiodescriptionrequestedchange-event.md): when it changes
- [`isHighContrastTextEnabled`](ishighcontrasttextenabled.md): another of the user's accessibility settings
