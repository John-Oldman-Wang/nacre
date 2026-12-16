---
type: reference
native: UISheetPresentationControllerDetent
status: partial
---

# `UISheetPresentationControllerDetent`

**`UISheetPresentationControllerDetent`** 表示抽屉卡片（[`UISheetPresentationController`](ui-sheet-presentation-controller.md)）可以停靠的一个高度档位，比如半屏、全屏，或者自定义高度。

**继承关系**：`EventTarget` → `NSObject` → `UISheetPresentationControllerDetent`

## 构造函数

不能用 `new` 创建。`new UISheetPresentationControllerDetent()` 抛 `TypeError: Illegal constructor: UISheetPresentationControllerDetent has no public initializer; use mediumDetent(), largeDetent(), or customDetent()`。

用下面三个静态方法创建档位对象。

## 静态方法

| 方法 | 说明 |
| --- | --- |
| [`UISheetPresentationControllerDetent.mediumDetent()`](ui-sheet-presentation-controller-detent/mediumdetent.md) | 系统预设的半屏高度档位 |
| [`UISheetPresentationControllerDetent.largeDetent()`](ui-sheet-presentation-controller-detent/largedetent.md) | 系统预设的全屏卡片高度档位 |
| [`UISheetPresentationControllerDetent.customDetent()`](ui-sheet-presentation-controller-detent/customdetent.md) | 自定义固定高度或按上下文动态算高度的档位 |

## 实例属性

| 属性 | 说明 |
| --- | --- |
| [`identifier`](ui-sheet-presentation-controller-detent/identifier.md) <small>只读</small> | 档位的编号字符串 |
| [`backgroundEffect`](ui-sheet-presentation-controller-detent/backgroundeffect.md) | 卡片停靠在这个档位时的背景视觉效果（需要 iOS 26.1+） |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| [`resolvedValueInContext()`](ui-sheet-presentation-controller-detent/resolvedvalueincontext.md) | 按给的上下文算出这个档位对应的高度（[pt](units.md)），不生效时返回 `null` |

## 示例

```js
const detents = [
  UISheetPresentationControllerDetent.customDetent({ height: 220, identifier: 'compact' }),
  UISheetPresentationControllerDetent.mediumDetent(),
  UISheetPresentationControllerDetent.largeDetent(),
];
console.log(detents.map((d) => d.identifier).join(', '));
```

**结果**：控制台输出 `compact, com.apple.UIKit.medium, com.apple.UIKit.large`。

## 对应的 iOS API

`UISheetPresentationControllerDetent`。

## 参见

- [`UISheetPresentationController`](ui-sheet-presentation-controller.md)：把档位数组赋给它的 `detents` 属性
- [`UISheetPresentationControllerDetentResolutionContext`](ui-sheet-presentation-controller-detent-resolution-context.md)
