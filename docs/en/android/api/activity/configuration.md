---
type: reference
native: "android.content.res.Resources#getConfiguration"
---

# `Activity`: `configuration` property

The read-only **`configuration`** property is the activity's configuration right now: screen orientation, the width and height available to the activity, pixel density, font scale, dark mode, language, and text direction.

## Value

A [`Configuration`](../configuration.md).

- Read-only. Assigning to it throws `TypeError`.
- It is a snapshot of the moment you read it: each read is a fresh copy, and if the configuration changes later, a copy you already read doesn't change. Its fields are all read-only.
- When the configuration changes, [`configurationchange`](configurationchange-event.md) is dispatched on the activity; read this property again in the callback.
- After the activity is destroyed, what you read is the configuration at the moment of destruction, and each read is still a fresh copy.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const before = activity.configuration;
  activity.addEventListener('configurationchange', () => {
    const now = activity.configuration;
    if (now.isNightModeActive !== before.isNightModeActive) console.log('Dark mode changed');
  });
});
```

**Effect**: When the user switches dark mode in the system settings, the console prints `Dark mode changed`.

## Corresponding Android API

`activity.getResources().getConfiguration()`. The object Java returns can be modified; here it is a read-only snapshot.

## See also

- [`Configuration`](../configuration.md)
- [`configurationchange`](configurationchange-event.md)
