---
type: reference
native: "android.app.Activity#reportFullyDrawn"
---

# `Activity`: `reportFullyDrawn()` method

The **`reportFullyDrawn()`** method tells the system that the activity has drawn all the content the user needs to start using it. The system uses this moment to measure how long the app took to start.

The first frame of an activity often has only an empty frame, while lists and images are still being fetched from the network or from files. Call it after that content is shown, and what the system measures is the time until the user can really use the app.

## Syntax

```
reportFullyDrawn()
```

### Parameters

None.

### Return value

None (`undefined`).

### Exceptions

**`DOMException`**

Called after the activity is destroyed, it throws `InvalidStateError`: `Failed to execute 'reportFullyDrawn' on 'Activity': the activity has been destroyed`.

## Description

- Nothing changes on the screen. It only affects the system's statistics of the startup time.
- After the call, the system log (logcat) has a line `Fully drawn` with how long it took from launch to this moment; Android Vitals in the Google Play Console also uses this moment for its startup time statistics. **Not verified on a device.**

## Examples

### Tell the system once the data is fetched and shown

```js
application.addEventListener('activitycreate', async (e) => {
  const activity = e.activity;
  const label = new TextView();
  label.text = 'Loading';
  label.textSize = 24;
  activity.contentView = label;

  const res = await fetch('https://example.com/');
  label.text = res.ok ? 'Loaded' : 'Failed to load';
  if (activity.lifecycleState !== 'destroyed') activity.reportFullyDrawn();
});
```

**Effect**

- The activity first shows `Loading`, and `Loaded` once the fetch is done.
- The system log has a line `Fully drawn`. **Not verified on a device.**
- When the activity is destroyed before the fetch is done, it isn't called and nothing is thrown.

## Corresponding Android API

`Activity.reportFullyDrawn()`.

## See also

- [`lifecycleState`](lifecyclestate.md): tell whether the activity is already destroyed
- [Handle activities and their lifecycle](../../guides/activities.md)
