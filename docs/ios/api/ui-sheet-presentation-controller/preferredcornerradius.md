---
type: reference
native: UISheetPresentationController.preferredCornerRadius
---

# `UISheetPresentationController`：`preferredCornerRadius` 属性

**`preferredCornerRadius`** 属性设置抽屉卡片顶部的圆角半径，单位 [pt](../units.md)。

## 值

非负数，或者 `null`（使用系统自动圆角，默认）。可读，可写。

### 写错时

- 写的既不是数也不是 `null` / `undefined`：抛 `TypeError: preferredCornerRadius must be a number or null`。
- 写负数、`NaN` 或 `Infinity`：抛 `RangeError: preferredCornerRadius must be a non-negative number or null`。

## 示例

```js
const sheet = modal.sheetPresentationController;
if (sheet) {
  sheet.preferredCornerRadius = 24;
  console.log(sheet.preferredCornerRadius);
  sheet.preferredCornerRadius = null;
}
```

**结果**：先设为 `24`，再写 `null` 恢复系统自动圆角。

## 对应的 iOS API

`UISheetPresentationController.preferredCornerRadius`。原生层用负数哨兵代表系统默认，这里直接转成 `null`。

## 参见

- [`UISheetPresentationController`](../ui-sheet-presentation-controller.md)
