---
type: reference
native: UISheetPresentationController.selectedDetentIdentifier
---

# `UISheetPresentationController`：`selectedDetentIdentifier` 属性

**`selectedDetentIdentifier`** 属性是抽屉卡片当前选中档位的编号，或 `null`（表示停在最小的可用档位）。

## 值

字符串，或者 `null`。默认是 `null`。

- 可读，可写。
- 写一个匹配 [`detents`](detents.md) 中某一项 [`identifier`](../ui-sheet-presentation-controller-detent/identifier.md) 的字符串，卡片会切换到对应高度；包在 [`animateChanges()`](animatechanges.md) 里写会带动画过渡。
- 通过代码改这个属性**不会**派发 [`detentchange`](detentchange-event.md) 事件，只有用户手动拖动切换才会派发。

## 示例

```js
const sheet = modal.sheetPresentationController;
if (sheet) {
  sheet.detents = [
    UISheetPresentationControllerDetent.mediumDetent(),
    UISheetPresentationControllerDetent.largeDetent(),
  ];
  sheet.animateChanges(() => {
    sheet.selectedDetentIdentifier = 'com.apple.UIKit.large';
  });
}
```

**效果**：卡片带动画切换到全屏高度。

## 对应的 iOS API

`UISheetPresentationController.selectedDetentIdentifier`。

## 参见

- [`detents`](detents.md)
- [`detentchange`](detentchange-event.md)
- [`animateChanges()`](animatechanges.md)
