---
type: reference
native: UISheetPresentationControllerDetentResolutionContext.maximumDetentValue
---

# `UISheetPresentationControllerDetentResolutionContext`：`maximumDetentValue` 属性

**`maximumDetentValue`** 属性是档位在当前容器里可以解析到的最大高度，单位 [pt](../units.md)。

## 值

数（pt）。只读，给它赋值抛 `TypeError`。

## 示例

```js
const detent = UISheetPresentationControllerDetent.customDetent({
  resolver: (context) => Math.min(360, context.maximumDetentValue * 0.5),
});
```

**效果**：在容器允许最大高度的一半和 360 pt 之间取较小值。

## 对应的 iOS API

`UISheetPresentationControllerDetentResolutionContext.maximumDetentValue`。

## 参见

- [`UISheetPresentationControllerDetentResolutionContext`](../ui-sheet-presentation-controller-detent-resolution-context.md)
- [`containerTraitCollection`](containertraitcollection.md)
