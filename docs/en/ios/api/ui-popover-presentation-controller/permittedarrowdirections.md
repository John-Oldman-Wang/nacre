---
type: reference
native: UIPopoverPresentationController.permittedArrowDirections
---

# `UIPopoverPresentationController`: `permittedArrowDirections` property

The **`permittedArrowDirections`** property is the set of directions the popover's arrow can point. The system picks one of these directions where the popover fits, and the popover's position follows.

## Value

An array of strings, each one of these directions:

| Value | Effect |
| --- | --- |
| `'up'` | The arrow points up; the popover is below the source |
| `'down'` | The arrow points down; the popover is above the source |
| `'left'` | The arrow points left; the popover is to the right of the source |
| `'right'` | The arrow points right; the popover is to the left of the source |

- Readable and writable.
- The default is all four directions. When presented with animation, the system first places the popover above the source, and switches to another direction if it doesn't fit; when presented without animation, the system picks above or below the source, and both have been observed.
- Once a navigation bar button has been written into [`sourceItem`](sourceitem.md), it reads as an empty array, and later writes have no effect, even after `sourceItem` is cleared.
- It always reads back in the order `'up'`, `'down'`, `'left'`, `'right'`, regardless of the order written.
- An empty array means no arrow: the popover covers the source.
- When popping out from a navigation bar button there is no arrow, and this property has no effect.
- No event fires when it changes: only the App itself can change it.

### Invalid values

- Not an array: throws `TypeError: permittedArrowDirections must be an array of direction names, got "up"`.
- The array contains a name that isn't recognized: nothing throws, the whole assignment has no effect, the property keeps its previous value, and the console prints a warning listing all available values:

```
[Nacre] permittedArrowDirections has no value "sideways"; expected one of: …, ignored
```

## Examples

```js
const sheet = UIAlertController.alertControllerWithTitle(null, { preferredStyle: 'actionSheet' });
const popover = sheet.popoverPresentationController;
if (popover) {
  popover.permittedArrowDirections = ['up'];
  console.log(popover.permittedArrowDirections.join(', '));
}
```

**Effect**: logs `up` to the console. Give it a source and present it, and the menu appears below the source with the arrow pointing up.

## Corresponding iOS API

`UIPopoverPresentationController.permittedArrowDirections`. `UIPopoverArrowDirectionUp` is written `'up'`, and several directions are written as an array; `UIPopoverArrowDirectionAny` is written as an array of all four directions.

## See also

- [`canOverlapSourceViewRect`](canoverlapsourceviewrect.md): whether the popover can cover the source when it doesn't fit
