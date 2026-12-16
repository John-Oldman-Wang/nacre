---
type: reference
native: "-[UIViewController viewDidLayoutSubviews]"
---

# `UIViewController`: `layout` event

The **`layout`** event fires after a view controller finishes laying out its root view's subviews, only on initial measurement or when the root view's `bounds.size` or `safeAreaInsets` changed since the previous emission.

## Syntax

```
page.addEventListener('layout', (event) => { })
```

## Event object

[`Event`](../event.md). There are no extra fields.

Cannot be canceled.

## When it fires

- Fires **synchronously on the spot** right after UIKit runs `viewDidLayoutSubviews`, when subviews have already been laid out and `page.view.bounds` and `page.view.safeAreaInsets` hold their updated values.
- Does not fire if the root view isn't loaded yet; deduplicated by `(view.bounds.size, view.safeAreaInsets)`.
- Removing the last `layout` listener resets the deduplication snapshot.

## Examples

```js
const page = new UIViewController();
page.addEventListener('layout', () => {
  console.log('did layout:', page.view.bounds.width, page.view.safeAreaInsets.bottom);
});
```

**Effect**: outputs the root view's updated width and bottom safe area inset on initial layout, rotation, or safe area change.

## Corresponding iOS API

Overriding `-[UIViewController viewDidLayoutSubviews]`.

## See also

- [`beforelayout`](beforelayout-event.md): fires just before subview layout starts
- [`UIView`: `layoutsubviews`](../ui-view/layoutsubviews-event.md)
