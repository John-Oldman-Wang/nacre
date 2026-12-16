---
type: reference
native: UIPresentationController
status: partial
---

# `UIPresentationController`

**`UIPresentationController`** 表示一个被弹出的页面由谁摆放、怎么摆放。页面被弹出时由系统创建。它是 [`UIPopoverPresentationController`](ui-popover-presentation-controller.md)（气泡式弹出的配置）和 [`UISheetPresentationController`](ui-sheet-presentation-controller.md)（抽屉卡片式弹出的配置）的父类，本身没有成员。

**继承关系**：`EventTarget` → `NSObject` → `UIPresentationController`

```
EventTarget
  └─ NSObject
       └─ UIPresentationController
            ├─ UIPopoverPresentationController
            └─ UISheetPresentationController
```

## 构造函数

不能用 `new` 创建。`new UIPresentationController()` 抛 `TypeError: Illegal constructor: UIPresentationController has no public initializer; the system creates it when a page is presented`。用到的是它的子类 [`UIPopoverPresentationController`](ui-popover-presentation-controller.md)（从页面的 [`popoverPresentationController`](ui-view-controller/popoverpresentationcontroller.md) 拿）和 [`UISheetPresentationController`](ui-sheet-presentation-controller.md)（从页面的 [`sheetPresentationController`](ui-view-controller/sheetpresentationcontroller.md) 拿）。

## 示例

```js
const sheet = UIAlertController.alertControllerWithTitle(null, { preferredStyle: 'actionSheet' });
console.log(sheet.popoverPresentationController instanceof UIPresentationController);
```

**结果**：控制台输出 `true`。

## 对应的 iOS API

`UIPresentationController`。

## 参见

- [`UIPopoverPresentationController`](ui-popover-presentation-controller.md)：气泡式弹出的配置
- [`UISheetPresentationController`](ui-sheet-presentation-controller.md)：抽屉卡片式弹出的配置
