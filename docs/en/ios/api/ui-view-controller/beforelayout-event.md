---
type: reference
native: "-[UIViewController viewWillLayoutSubviews]"
---

# `UIViewController`: `beforelayout` event

The **`beforelayout`** event fires just before a view controller lays out its root view's subviews, only on initial measurement or when the root view's `bounds.size` or `safeAreaInsets` changed since the previous emission.

## Syntax

```
page.addEventListener('beforelayout', (event) => { })
```

## Event object

[`Event`](../event.md). There are no extra fields.

Cannot be canceled.

## When it fires

- Fires **synchronously on the spot** right after UIKit runs `viewWillLayoutSubviews`, before subviews are positioned, making it suitable for adjusting constraints or insets.
- Does not fire if the root view isn't loaded yet; deduplicated by `(view.bounds.size, view.safeAreaInsets)`.
- Removing the last `beforelayout` listener resets the deduplication snapshot.

## Examples

```js
const page = new UIViewController();
page.addEventListener('beforelayout', () => {
  console.log('will layout:', page.view.bounds.width, page.view.bounds.height);
});
```

**Effect**: outputs the root view's width and height on initial layout, rotation, or safe area change.

## Corresponding iOS API

Overriding `-[UIViewController viewWillLayoutSubviews]`.

## See also

- [`layout`](layout-event.md): fires after the root view finishes laying out subviews
- [`UIView`: `layoutsubviews`](../ui-view/layoutsubviews-event.md)
