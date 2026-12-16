---
type: reference
native: UISheetPresentationController.prefersPageSizing
---

# `UISheetPresentationController`：`prefersPageSizing` 属性

**`prefersPageSizing`** 属性控制抽屉卡片是否按系统的页面可读宽度规则定宽，而不是使用页面自己的尺寸。

## 值

布尔值。可读，可写。

## 示例

```js
const sheet = modal.sheetPresentationController;
if (sheet) {
  sheet.prefersPageSizing = false;
}
```

**效果**：在支持页面定宽的环境中改按其他尺寸策略排版。

## 对应的 iOS API

`UISheetPresentationController.prefersPageSizing`。

## 参见

- [`UISheetPresentationController`](../ui-sheet-presentation-controller.md)
