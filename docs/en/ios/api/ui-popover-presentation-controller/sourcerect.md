---
type: reference
native: UIPopoverPresentationController.sourceRect
---

# `UIPopoverPresentationController`: `sourceRect` property

The **`sourceRect`** property is the part of [`sourceView`](sourceview.md) the popover points at.

## Value

A [`CGRect`](../structs.md), or `null`. The coordinates are in `sourceView`'s own coordinate system, in [pt](../units.md).

- Readable and writable. On write it also accepts a plain object with the four fields `x`, `y`, `width`, and `height`; it always reads back as a `CGRect`.
- The default is `null`: it points at the whole `sourceView`. When the size of `sourceView` changes, the popover adjusts with it.
- Once a rectangle is written, the popover points at that rectangle. For example, if `sourceView` is the view of a whole view controller, use it to point at a single spot on that view controller.
- It has no effect without a `sourceView`.
- No event fires when it changes: only the App itself can change it.

### Invalid values

- Not an object: throws `TypeError: sourceRect needs an object with all of: x, y, width, height`.
- A field is missing or isn't a finite number: throws `TypeError: sourceRect is missing y, or it is not a finite number` (the message names the first field with a problem).

The value stays unchanged.

## Examples

```js
const page = new UIViewController();
const sheet = UIAlertController.alertControllerWithTitle(null, { preferredStyle: 'actionSheet' });
const popover = sheet.popoverPresentationController;
if (popover) {
  popover.sourceView = page.view;
  popover.sourceRect = new CGRect(180, 400, 10, 10);
  console.log(String(popover.sourceRect));
}
```

**Result**: logs `CGRect(180, 400, 10, 10)` to the console. Present `sheet` from `page`, and the popover points at the 10×10 pt square at (180, 400) on the view controller.

## Corresponding iOS API

`UIPopoverPresentationController.sourceRect`. `CGRectNull` is written `null`.

## See also

- [`sourceView`](sourceview.md)
