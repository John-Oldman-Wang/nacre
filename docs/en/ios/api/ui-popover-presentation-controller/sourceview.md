---
type: reference
native: UIPopoverPresentationController.sourceView
---

# `UIPopoverPresentationController`: `sourceView` property

The **`sourceView`** property is the view the view controller pops out from. Usually it is the button the user tapped.

## Value

A [`UIView`](../ui-view.md), or `null`.

- Readable and writable.
- The default is `null`: no source.
- Once a view is written, the popover appears next to that view with the arrow pointing at it. Which part of the view it points at is decided by [`sourceRect`](sourcerect.md); by default, the whole view.
- The view must be on screen. If it isn't, nothing throws, and the popover appears in the top-left corner of the screen.
- A navigation bar button isn't a view; write it into [`sourceItem`](sourceitem.md).
- The share sheet only accepts a view against the bottom edge of the screen (a button whose bottom edge is within 40 pt of the bottom edge of the safe area). Write any other view and the system discards it on the spot; it reads back `null`.
- No event fires when it changes: the system discards a source only at the moment it is written, and at all other times only the App itself can change it.

### Invalid values

- Not a native object: throws `TypeError: sourceView needs a native object or null, got "Button"`.
- A native object that isn't a view: throws `TypeError: sourceView needs a UIView or null`.

The value stays unchanged.

## Examples

```js
const more = UIButton.buttonWithType('system');
const sheet = UIAlertController.alertControllerWithTitle(null, { preferredStyle: 'actionSheet' });
const popover = sheet.popoverPresentationController;
if (popover) {
  popover.sourceView = more;
  console.log(popover.sourceView === more);
}
```

**Result**: logs `true` to the console. Present `sheet` while `more` is on screen, and the menu appears next to `more`.

## Corresponding iOS API

`UIPopoverPresentationController.sourceView`.

## See also

- [`sourceRect`](sourcerect.md): which part of the view it points at
- [`sourceItem`](sourceitem.md): popping out from a navigation bar button
