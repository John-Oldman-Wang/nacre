---
type: reference
native: UISheetPresentationControllerDetentResolutionContext
---

# `UISheetPresentationControllerDetentResolutionContext`

**`UISheetPresentationControllerDetentResolutionContext`** 表示系统在解析自定义档位（[`customDetent()`](ui-sheet-presentation-controller-detent/customdetent.md)）高度时传入的上下文信息，包含容器当时的外观特征和卡片允许的最大高度。

**继承关系**：`EventTarget` → `NSObject` → `UISheetPresentationControllerDetentResolutionContext`

## 构造函数

不能用 `new` 创建。`new UISheetPresentationControllerDetentResolutionContext()` 抛 `TypeError: Illegal constructor: UISheetPresentationControllerDetentResolutionContext has no public initializer; it is passed to a custom detent resolver`。

由系统在调用动态 `customDetent` 的 `resolver` 回调时作为参数传入。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| [`containerTraitCollection`](ui-sheet-presentation-controller-detent-resolution-context/containertraitcollection.md) <small>只读</small> | 抽屉容器视图的外观特征（[`UITraitCollection`](ui-trait-collection.md)） |
| [`maximumDetentValue`](ui-sheet-presentation-controller-detent-resolution-context/maximumdetentvalue.md) <small>只读</small> | 档位能解析到的最大高度，单位 [pt](units.md) |

## 示例

```js
const detent = UISheetPresentationControllerDetent.customDetent({
  identifier: 'sixty-percent',
  resolver: (context) => {
    console.log(context instanceof UISheetPresentationControllerDetentResolutionContext);
    return context.maximumDetentValue * 0.6;
  },
});
```

**效果**：抽屉展示时，系统同步调用 `resolver`，按容器当下最大可用高度的 60% 返回档位高度。

## 对应的 iOS API

`UISheetPresentationControllerDetentResolutionContext` 协议。

## 参见

- [`UISheetPresentationControllerDetent.customDetent()`](ui-sheet-presentation-controller-detent/customdetent.md)
- [`UISheetPresentationControllerDetent.resolvedValueInContext()`](ui-sheet-presentation-controller-detent/resolvedvalueincontext.md)
