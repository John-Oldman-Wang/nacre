---
type: reference
native: "android.app.Activity#setVolumeControlStream"
---

# `Activity`: `volumeControlStream` property

The **`volumeControlStream`** property is which kind of sound the phone's volume keys adjust while this activity is in the foreground.

Android divides sound into several kinds, each with its own volume: media (music, video, games), ringtone, alarm, notification, call, and so on. Activities such as music players and games set it to `'music'`: while the activity is in the foreground, the volume keys adjust the media volume, whether or not anything is playing at the moment.

## Value

`null`, or one of these strings:

| Value | The volume keys adjust |
| --- | --- |
| `null` | Decided by the system, by what is playing at the moment |
| `'music'` | The media volume: music, video, games |
| `'ring'` | The ringtone volume |
| `'alarm'` | The alarm volume |
| `'notification'` | The notification volume |
| `'voiceCall'` | The call volume |
| `'system'` | The volume of system sounds |
| `'dtmf'` | The volume of the dial pad tones |
| `'accessibility'` | The accessibility volume: the voice of the screen reader |
| `'assistant'` | The voice assistant's volume. Only from Android 17 |

- Readable: yes. What you read back is the value you wrote.
- Writable: yes. Writing `undefined` is the same as writing `null`.
- Default: `null`.
- It only has an effect while this activity is in the foreground. That pressing the volume keys actually adjusts the volume of this kind of sound is **not verified on a device**.
- Only JS changes it, so there is no change event.
- After the activity is destroyed it can still be read and written, reading back the last value written, but it no longer has any effect.

### Invalid values

Doesn't throw. The console prints a warning listing all valid names, and the value doesn't change:

```
[Nacre] volumeControlStream has no value "loud"; expected one of: voiceCall / system / ring / music / alarm / notification / dtmf / accessibility / assistant, ignored
```

This is the warning on Android 17. On older systems the list has no `assistant`, and writing `'assistant'` also prints the warning and leaves the value unchanged.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.volumeControlStream = 'music';
  console.log(activity.volumeControlStream);
});
```

**Effect**

- The console prints `music`.
- While this activity is in the foreground, the volume keys adjust the media volume. **Not verified on a device.**

## Corresponding Android API

`Activity.setVolumeControlStream(int)` and `getVolumeControlStream()`, combined into one read-write property. The values are `AudioManager.STREAM_*` with the prefix removed: `STREAM_VOICE_CALL` is written `'voiceCall'`, and so on. Java uses `AudioManager.USE_DEFAULT_STREAM_TYPE` to mean the system decides; here it is `null`.

## See also

- [`screenBrightness`](screenbrightness.md): the screen brightness while the activity is in the foreground
- [`Activity`](../activity.md)
