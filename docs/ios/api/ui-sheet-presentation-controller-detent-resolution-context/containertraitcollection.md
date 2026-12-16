---
type: reference
native: UISheetPresentationControllerDetentResolutionContext.containerTraitCollection
---

# `UISheetPresentationControllerDetentResolutionContext`：`containerTraitCollection` 属性

**`containerTraitCollection`** 属性是抽屉容器视图当前的外观特征（[`UITraitCollection`](../ui-trait-collection.md)）。

## 值

[`UITraitCollection`](../ui-trait-collection.md)。

- 只读。给它赋值抛 `TypeError`。
- 可以在自定义档位 `resolver` 里读 `verticalSizeClass`、`horizontalSizeClass` 等字段决定档位高度或在特定尺寸下返回 `null`。

## 示例

```js
const detent = UISheetPresentationControllerDetent.customDetent({
  resolver: (context) => (
    context.containerTraitCollection.verticalSizeClass === 'compact' ? null : 240
  ),
});
```

**效果**：垂直方向空间紧凑（如横屏）时返回 `null` 停用该档位，其余情况返回 `240` pt。

## 对应的 iOS API

`UISheetPresentationControllerDetentResolutionContext.containerTraitCollection`。

## 参见

- [`UISheetPresentationControllerDetentResolutionContext`](../ui-sheet-presentation-controller-detent-resolution-context.md)
- [`maximumDetentValue`](maximumdetentvalue.md)
