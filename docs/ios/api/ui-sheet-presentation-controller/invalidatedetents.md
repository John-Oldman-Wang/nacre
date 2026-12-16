---
type: reference
native: "-[UISheetPresentationController invalidateDetents]"
---

# `UISheetPresentationController`：`invalidateDetents()` 方法

**`invalidateDetents()`** 方法通知抽屉控制器在下一次布局时重新计算自定义档位（[`customDetent()`](../ui-sheet-presentation-controller-detent/customdetent.md)）的高度，需要 iOS 16+。

## 语法

```
invalidateDetents()
```

### 参数

无。

### 返回值

无（`undefined`）。

### 异常

无。

## 示例

```js
let contentHeight = 220;
const detent = UISheetPresentationControllerDetent.customDetent({
  identifier: 'dynamic',
  resolver: () => contentHeight,
});
sheet.detents = [detent];

// 内容高度变化后重新计算档位高度
contentHeight = 320;
sheet.animateChanges(() => {
  sheet.invalidateDetents();
});
```

**效果**：卡片在下一次布局时重新调用 `resolver` 并动画调整到 `320` pt。

## 对应的 iOS API

`-[UISheetPresentationController invalidateDetents]`。

## 参见

- [`animateChanges()`](animatechanges.md)
- [`UISheetPresentationControllerDetent.customDetent()`](../ui-sheet-presentation-controller-detent/customdetent.md)
