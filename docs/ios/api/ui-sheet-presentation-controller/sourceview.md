---
type: reference
native: UISheetPresentationController.sourceView
---

# `UISheetPresentationController`：`sourceView` 属性

**`sourceView`** 属性指定抽屉卡片在适用的宽屏场景下（如 iPad）在视觉上对齐或居中的来源视图。

## 值

[`UIView`](../ui-view.md)，或者 `null`（默认）。可读，可写。

### 写错时

给的不是 `UIView` 也不是 `null` 时抛 `TypeError`。

## 示例

```js
const sheet = modal.sheetPresentationController;
if (sheet) {
  sheet.sourceView = button;
}
```

**效果**：在支持按来源摆放的设备上，抽屉围绕 `button` 对齐或展开。

## 对应的 iOS API

`UISheetPresentationController.sourceView`。

## 参见

- [`UISheetPresentationController`](../ui-sheet-presentation-controller.md)
