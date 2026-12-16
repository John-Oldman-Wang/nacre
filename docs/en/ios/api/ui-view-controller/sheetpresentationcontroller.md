---
type: reference
native: UIViewController.sheetPresentationController
---

# `UIViewController`: `sheetPresentationController` property

The **`sheetPresentationController`** property is the configuration used when presenting this view controller modally as a resizable bottom sheet. Use it to configure height detents, the drag grabber, corner radius, and related sheet behavior.

## Value

[`UISheetPresentationController`](../ui-sheet-presentation-controller.md), or `null`.

- Read-only. Assigning to it throws `TypeError: Cannot set property sheetPresentationController of #<UIViewController> which has only a getter`.
- Exists when [`modalPresentationStyle`](modalpresentationstyle.md) is `'automatic'`, `'pageSheet'`, or `'formSheet'` (`new UIViewController()` defaults to `'automatic'`).
- Returns `null` for other styles such as `'fullScreen'`, `'overFullScreen'`, or `'popover'`.
- Reading it repeatedly on the same view controller returns the same object.
- Read and configure it before calling [`presentViewController()`](presentviewcontroller.md).

## Examples

```js
const page = new UIViewController();
const sheet = page.sheetPresentationController;
if (sheet) {
  sheet.detents = [
    UISheetPresentationControllerDetent.mediumDetent(),
    UISheetPresentationControllerDetent.largeDetent(),
  ];
  sheet.prefersGrabberVisible = true;
}
```

**Result**: presenting `page` modally shows a resizable medium/large sheet with a drag grabber at the top.

## Corresponding iOS API

`UIViewController.sheetPresentationController`.

## See also

- [`UISheetPresentationController`](../ui-sheet-presentation-controller.md): sheet presentation configuration
- [`modalPresentationStyle`](modalpresentationstyle.md): presentation styles
- [`popoverPresentationController`](popoverpresentationcontroller.md): popover presentation configuration
