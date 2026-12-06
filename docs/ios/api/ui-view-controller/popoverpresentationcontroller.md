---
type: reference
native: UIViewController.popoverPresentationController
---

# `UIViewController`：`popoverPresentationController` 属性

**`popoverPresentationController`** 属性是这个页面以气泡的形式弹出时的配置。在它上面写来源，页面就从那个来源弹出。

## 值

[`UIPopoverPresentationController`](../ui-popover-presentation-controller.md)，或者 `null`。

- 可读，不可写。给它赋值抛 `TypeError: Cannot set property popoverPresentationController of #<UIAlertController> which has only a getter`（`#<…>` 里是这个页面的类名）。
- 页面的 [`modalPresentationStyle`](modalpresentationstyle.md) 是 `'popover'` 时才有，别的样式读出来是 `null`。
- 底部菜单（[`UIAlertController`](../ui-alert-controller.md) 的 `'actionSheet'` 样式）和分享面板（[`UIActivityViewController`](../ui-activity-view-controller.md)）一创建就有。
- 提示框（`'alert'` 样式）读出来是 `null`，它总是出现在屏幕正中。
- 普通页面把 `modalPresentationStyle` 设成 `'popover'` 之后才有。在 iPhone 上，这样的页面不管有没有来源，弹出来都是从底部升起的整屏高卡片，来源不改变它的位置。
- 同一个页面每次读到的是同一个对象。
- 在弹出之前读它、写好来源。

## 示例

```js
const sheet = UIAlertController.alertControllerWithTitle(null, { preferredStyle: 'actionSheet' });
const alert = UIAlertController.alertControllerWithTitle('提示', { preferredStyle: 'alert' });
console.log(sheet.popoverPresentationController instanceof UIPopoverPresentationController);
console.log(alert.popoverPresentationController);
```

**结果**：控制台先输出 `true`，再输出 `null`。

## 对应的 iOS API

`UIViewController.popoverPresentationController`。

## 参见

- [`UIPopoverPresentationController`](../ui-popover-presentation-controller.md)：在它上面写来源
- [`modalPresentationStyle`](modalpresentationstyle.md)：弹出的样式
