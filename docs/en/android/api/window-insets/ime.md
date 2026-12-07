---
type: reference
native: "android.view.WindowInsets#getInsets"
---

# `WindowInsets`: `ime` property

The read-only **`ime`** property is how much of each of the window's four edges is taken by the soft keyboard. The soft keyboard is the keyboard that pops up from the bottom of the screen for typing; Android calls it the input method (IME).

## Value

An [`Insets`](../insets.md) whose four edges are in [dp](../units.md) and can be fractional.

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- When the keyboard is hidden, all four edges are 0.
- When the keyboard is shown, `bottom` is the distance from the bottom edge of the window to the top of the keyboard. On a Pixel 6 (Android 17, Gboard) it is 346.29 dp: the window is 914.3 dp high and the top of the keyboard is at 568 dp. With the emoji panel it is 470.1 dp.
- `bottom` is counted from the bottom edge of the window, including the part taken by the navigation bar. If the content already has padding for the bottom edge of [`systemBars`](systembars.md), move it up by a further `ime.bottom − systemBars.bottom` to get above the keyboard.
- In landscape, Gboard fills the whole screen and takes no insets, so `ime` is 0 (tried by hand on a Pixel 6). Whether the keyboard is on screen is [`isVisible('ime')`](isvisible.md).
- `WindowInsets` is a snapshot, and a value you have obtained doesn't change. After the keyboard shows or hides, the activity dispatches [`windowinsetschange`](../activity/windowinsetschange-event.md).

Showing and hiding the keyboard is animated. As soon as the animation starts, reading [`activity.windowInsets`](../activity/windowinsets.md) already gives the end value; the value for each frame of the animation comes from the [`windowinsetsanimationprogress`](../activity/windowinsetsanimationprogress-event.md) event, see [`WindowInsetsAnimation`](../window-insets-animation.md).

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    console.log(insets.ime.bottom > 0 ? 'keyboard shown' : 'keyboard hidden');
  });
});
```

**Result**: With an input field in the activity, tapping the field shows the keyboard and prints `keyboard shown`; hiding the keyboard prints `keyboard hidden`.

## Corresponding Android API

`WindowInsets.getInsets(WindowInsets.Type.ime())`. Java returns integer pixels; here the values are in dp. Java's `isVisible(WindowInsets.Type.ime())` is [`isVisible('ime')`](isvisible.md).

## See also

- [Moving the interface with the keyboard](../../guides/keyboard.md)
- [`WindowInsetsAnimation`](../window-insets-animation.md): the insets frame by frame while the keyboard shows or hides
- [`softInputAdjust`](../activity/softinputadjust.md): whether the system pushes the window when the keyboard shows
