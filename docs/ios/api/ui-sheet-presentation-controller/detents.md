---
type: reference
native: UISheetPresentationController.detents
---

# `UISheetPresentationController`：`detents` 属性

**`detents`** 属性是抽屉卡片可以停靠的高度档位数组，按高度从小到大排列。

## 值

[`UISheetPresentationControllerDetent`](../ui-sheet-presentation-controller-detent.md) 的数组，必须至少有一个元素。

- 可读，可写。
- 默认值通常是 `[UISheetPresentationControllerDetent.largeDetent()]`。
- 写入时数组成员由抽屉对象保管，不需要额外存变量，其中的自定义档位 `resolver` 在抽屉展示期间保持有效。

### 写错时

- 写的不是数组 / 可迭代对象，或有元素不是 `UISheetPresentationControllerDetent`：抛 `TypeError`。
- 写入空数组 `[]`：抛 `RangeError: detents cannot be empty`。

原列表保持不变。

## 示例

```js
const sheet = page.sheetPresentationController;
if (sheet) {
  sheet.detents = [
    UISheetPresentationControllerDetent.mediumDetent(),
    UISheetPresentationControllerDetent.largeDetent(),
  ];
}
```

**效果**：卡片支持停靠在半屏和全屏两个高度档位。

## 对应的 iOS API

`UISheetPresentationController.detents`。

## 参见

- [`UISheetPresentationControllerDetent`](../ui-sheet-presentation-controller-detent.md)
- [`selectedDetentIdentifier`](selecteddetentidentifier.md)
- [`invalidateDetents()`](invalidatedetents.md)
