---
type: reference
native: UIPresentationController
status: partial
---

# `UIPresentationController`

**`UIPresentationController`** represents what places a presented view controller on screen, and how. The system creates it when a view controller is presented. It is the parent class of [`UIPopoverPresentationController`](ui-popover-presentation-controller.md) (the configuration for presenting as a popover) and has no members of its own.

**Inheritance**: `EventTarget` → `NSObject` → `UIPresentationController`

```
EventTarget
  └─ NSObject
       └─ UIPresentationController
            └─ UIPopoverPresentationController
```

## Constructor

Can't be created with `new`. `new UIPresentationController()` throws `TypeError: Illegal constructor: UIPresentationController has no public initializer; the system creates it when a page is presented`. What you work with is its subclass [`UIPopoverPresentationController`](ui-popover-presentation-controller.md), which you get from the view controller's [`popoverPresentationController`](ui-view-controller/popoverpresentationcontroller.md).

## Examples

```js
const sheet = UIAlertController.alertControllerWithTitle(null, { preferredStyle: 'actionSheet' });
console.log(sheet.popoverPresentationController instanceof UIPresentationController);
```

**Result**: logs `true` to the console.

## Corresponding iOS API

`UIPresentationController`.

## See also

- [`UIPopoverPresentationController`](ui-popover-presentation-controller.md): the configuration for presenting as a popover
