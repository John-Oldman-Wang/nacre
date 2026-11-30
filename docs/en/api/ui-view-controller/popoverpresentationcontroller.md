---
type: reference
native: UIViewController.popoverPresentationController
---

# `UIViewController`: `popoverPresentationController` property

The **`popoverPresentationController`** property is the configuration used when this view controller is presented as a popover. Write a source on it, and the view controller pops out from that source.

## Value

A [`UIPopoverPresentationController`](../ui-popover-presentation-controller.md), or `null`.

- Read-only. Assigning to it throws `TypeError: Cannot set property popoverPresentationController of #<UIAlertController> which has only a getter` (the name inside `#<…>` is this view controller's class name).
- It exists only when the view controller's [`modalPresentationStyle`](modalpresentationstyle.md) is `'popover'`; with any other style it reads `null`.
- Bottom menus ([`UIAlertController`](../ui-alert-controller.md) in the `'actionSheet'` style) and share sheets ([`UIActivityViewController`](../ui-activity-view-controller.md)) have it from the moment they are created.
- Alert boxes (the `'alert'` style) read `null`: they always appear in the middle of the screen.
- An ordinary view controller has it only after its `modalPresentationStyle` is set to `'popover'`. On iPhone, such a view controller is presented as a full-height sheet rising from the bottom whether or not it has a source; the source doesn't change its position.
- Reading it on the same view controller always returns the same object.
- Read it and write the source before presenting.

## Examples

```js
const sheet = UIAlertController.alertControllerWithTitle(null, { preferredStyle: 'actionSheet' });
const alert = UIAlertController.alertControllerWithTitle('Notice', { preferredStyle: 'alert' });
console.log(sheet.popoverPresentationController instanceof UIPopoverPresentationController);
console.log(alert.popoverPresentationController);
```

**Result**: the console logs `true` first, then `null`.

## Corresponding iOS API

`UIViewController.popoverPresentationController`.

## See also

- [`UIPopoverPresentationController`](../ui-popover-presentation-controller.md): write the source on it
- [`modalPresentationStyle`](modalpresentationstyle.md): the presentation style
