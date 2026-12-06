---
type: reference
native: UIPopoverPresentationController.backgroundColor
---

# `UIPopoverPresentationController`: `backgroundColor` property

The **`backgroundColor`** property is the popover's background color.

## Value

A color string, or `null`. For how to write colors, see [Colors](../ui-color.md).

- Readable and writable. On write it also accepts a [`UIColor`](../ui-color.md) object.
- The default is `null`: the system's background color.
- A string written reads back unchanged; for example, writing `'#ff0000'` reads back `'#ff0000'`.
- When the content inside the popover has its own background color, this color isn't visible. The effect on bottom menus and share sheets is **not verified**.
- No event fires when it changes: only the App itself can change it.

### Invalid values

Writing a color that isn't recognized, or a value that isn't a string, a `UIColor`, or `null`: nothing throws, the property keeps its previous value, and the console prints a warning.

## Examples

```js
const sheet = UIAlertController.alertControllerWithTitle(null, { preferredStyle: 'actionSheet' });
const popover = sheet.popoverPresentationController;
if (popover) {
  popover.backgroundColor = 'systemIndigo';
  console.log(popover.backgroundColor);
}
```

**Result**: logs `systemIndigo` to the console.

## Corresponding iOS API

`UIPopoverPresentationController.backgroundColor`.

## See also

- [Colors](../ui-color.md)
