---
type: reference
native: UIViewController.sheetPresentationController
---

# `UIViewController`：`sheetPresentationController` 属性

**`sheetPresentationController`** 属性是这个页面以抽屉卡片形式模态弹出时的配置。在它上面设半屏/全屏档位、顶部的拖动抓手条、圆角半径等。

## 值

[`UISheetPresentationController`](../ui-sheet-presentation-controller.md)，或者 `null`。

- 可读，不可写。给它赋值抛 `TypeError: Cannot set property sheetPresentationController of #<UIViewController> which has only a getter`。
- 页面的 [`modalPresentationStyle`](modalpresentationstyle.md) 是 `'automatic'`、`'pageSheet'` 或 `'formSheet'` 时才有（`new UIViewController()` 默认就是 `'automatic'`）。
- 设为 `'fullScreen'`、`'overFullScreen'` 或 `'popover'` 等其他样式时读出来是 `null`。
- 同一个页面每次读到的是同一个对象。
- 一般在调 [`presentViewController()`](presentviewcontroller.md) 之前读出来并设好 `detents` 等属性。

## 示例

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

**结果**：这个页面被模态弹出时以可拖动切换的半屏/全屏抽屉呈现，顶部显示抓手条。

## 对应的 iOS API

`UIViewController.sheetPresentationController`。

## 参见

- [`UISheetPresentationController`](../ui-sheet-presentation-controller.md)：抽屉样式与档位配置
- [`modalPresentationStyle`](modalpresentationstyle.md)：弹出的样式
- [`popoverPresentationController`](popoverpresentationcontroller.md)：气泡样式弹出配置
