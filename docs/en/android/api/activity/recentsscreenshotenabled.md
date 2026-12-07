---
type: reference
native: "android.app.Activity#setRecentsScreenshotEnabled"
---

# `Activity`: `recentsScreenshotEnabled` property

The **`recentsScreenshotEnabled`** property says whether, in the recent apps screen, the card of this activity's task shows a screenshot of the activity. One card in the recent apps screen is one task; for what a task is, see [`finish()`](finish.md).

> **Note**: This property only exists from Android 13. On Android 11 and 12 activities don't have it; check `'recentsScreenshotEnabled' in activity` before using it.

## Value

A boolean.

- Readable: yes. What you read back is the value you wrote.
- Writable: yes.
- Default: `true`.
- `true`: the card shows a screenshot of the activity.
- `false`: after the user leaves the App, the card shows no screenshot; it is a blank card. When the recent apps screen is opened straight from the App, the card shows the App as it is at that moment, content included. Screenshots and screen recordings work as usual. To keep the content out of screenshots and screen recordings too, use [`isSecure`](issecure.md).
- Only JS changes it, so there is no change event.
- After the activity is destroyed it can still be read and written, reading back the last value written, but it no longer has any effect.

### Invalid values

There are no invalid values: the value you write is converted with `Boolean()`. Writing `1` gives `true`, writing `0`, `''`, or `null` gives `false`, and writing the string `'false'` gives `true`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  if ('recentsScreenshotEnabled' in activity) {
    activity.recentsScreenshotEnabled = false;
    console.log(activity.recentsScreenshotEnabled);
  }
});
```

**Effect**

- From Android 13 the console prints `false`; on older systems it prints nothing.
- After going to the home screen and then opening the recent apps screen, the app's card is blank.

## Corresponding Android API

`Activity.setRecentsScreenshotEnabled(boolean)`. Java only has the method that sets it and no method that reads it; here it is a read-write property, and what you read back is the value JS wrote.

## See also

- [`isSecure`](issecure.md): keep this activity out of screenshots and screen recordings too
- [`Activity`](../activity.md)
