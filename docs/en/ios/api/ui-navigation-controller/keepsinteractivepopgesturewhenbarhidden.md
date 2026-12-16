---
type: reference
native: "Nacre UINavigationController.keepsInteractivePopGestureWhenBarHidden"
---

# `UINavigationController`: `keepsInteractivePopGestureWhenBarHidden` property

The **`keepsInteractivePopGestureWhenBarHidden`** property controls whether the system's interactive back-swipe gestures stay active when the navigation bar is hidden.

## Value

Boolean; defaults to `false`.

- When `false`, UIKit's default behavior applies: hiding the navigation bar via [`isNavigationBarHidden`](isnavigationbarhidden.md) or [`setNavigationBarHidden()`](setnavigationbarhidden.md) stops the system's interactive pop recognizers from recognizing.
- When `true`, interactive back-swipe continues to work even while the navigation bar is hidden, as long as there is more than one view controller on the stack and the recognizer ([`interactivePopGestureRecognizer`](interactivepopgesturerecognizer.md) or, on iOS 26+, [`interactiveContentPopGestureRecognizer`](interactivecontentpopgesturerecognizer.md)) is enabled.
- If a [`beforebegin`](../ui-gesture-recognizer/beforebegin-event.md) listener is also attached to the recognizer, both this setting and the listener must allow it; calling `event.preventDefault()` in `beforebegin` still blocks an individual swipe.
- When only one view controller is on the stack (at the root), the gesture never begins even if `true`, preventing stack corruption.

## Examples

```js
const nav = new UINavigationController(rootPage);
nav.isNavigationBarHidden = true;
nav.keepsInteractivePopGestureWhenBarHidden = true;
```

**Effect**: after hiding the navigation bar and pushing another page, users can still swipe back from the left edge (or from the content area on iOS 26+).

## Corresponding iOS API

There is no single corresponding system property. In native UIKit, apps keep interactive pop alive when hiding the bar by providing a custom `interactivePopGestureRecognizer.delegate`; here the runtime handles that check when this switch is enabled (while refusing to begin on the root view controller).

## See also

- [`isNavigationBarHidden`](isnavigationbarhidden.md)
- [`interactivePopGestureRecognizer`](interactivepopgesturerecognizer.md)
- [`interactiveContentPopGestureRecognizer`](interactivecontentpopgesturerecognizer.md)
- [`UIGestureRecognizer`: `beforebegin`](../ui-gesture-recognizer/beforebegin-event.md)
