---
type: reference
native: UIPresentationController
status: partial
---

# `UIPresentationController`

**`UIPresentationController`** represents what places a presented view controller on screen, and how. The system creates it when a view controller is presented. It is the parent class of [`UIPopoverPresentationController`](ui-popover-presentation-controller.md) (popover presentation) and [`UISheetPresentationController`](ui-sheet-presentation-controller.md) (sheet presentation) and has no members of its own.

**Inheritance**: `EventTarget` → `NSObject` → `UIPresentationController`

```
EventTarget
  └─ NSObject
       └─ UIPresentationController
            ├─ UIPopoverPresentationController
            └─ UISheetPresentationController
```

## Constructor

Can't be created with `new`. `new UIPresentationController()` throws `TypeError: Illegal constructor: UIPresentationController has no public initializer; the system creates it when a page is presented`. What you work with are its subclasses [`UIPopoverPresentationController`](ui-popover-presentation-controller.md) (from the view controller's [`popoverPresentationController`](ui-view-controller/popoverpresentationcontroller.md)) and [`UISheetPresentationController`](ui-sheet-presentation-controller.md) (from the view controller's [`sheetPresentationController`](ui-view-controller/sheetpresentationcontroller.md)).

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
- [`UISheetPresentationController`](ui-sheet-presentation-controller.md): the configuration for presenting as a bottom sheet
