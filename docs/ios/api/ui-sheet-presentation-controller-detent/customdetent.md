---
type: reference
native: "+[UISheetPresentationControllerDetent customDetentWithIdentifier:resolver:]"
---

# `UISheetPresentationControllerDetent.customDetent()` 静态方法

**`customDetent()`** 静态方法创建一个自定义高度的档位，支持固定高度，或者传入一个按上下文动态算高度的回调函数（需要 iOS 16+）。

## 语法

```
UISheetPresentationControllerDetent.customDetent({ height, identifier })
UISheetPresentationControllerDetent.customDetent({ resolver, identifier })
```

### 参数

**`options.height`**

数（单位 [pt](../units.md)，必须大于 `0`）。固定高度档位。未传 `resolver` 时必填。

**`options.resolver`**

同步回调函数 `(context) => number | null | undefined`。系统需要解析档位高度时调用，传入 [`UISheetPresentationControllerDetentResolutionContext`](../ui-sheet-presentation-controller-detent-resolution-context.md)。

- 返回正数：该上下文中档位的高度（pt）。
- 返回 `null` 或 `undefined`：在这个上下文中停用该档位。
- 返回非数字或非正数时抛 `TypeError` / `RangeError`。

**`options.identifier`**

可选字符串，或 `null`。档位编号；不传时由 UIKit 自动分配默认编号。

### 返回值

[`UISheetPresentationControllerDetent`](../ui-sheet-presentation-controller-detent.md)。

### 异常

**`TypeError`**

- 参数不是对象：`customDetent needs an options object`。
- `resolver` 不是函数：`customDetent: resolver must be a function`。
- 既没有给 `resolver` 也没有给 `height`：`customDetent needs either height or resolver`。
- `height` 不是数：`customDetent: height must be a number`。

**`RangeError`**

- `height` 不是有限正数（`<= 0`、`NaN`、`Infinity`）：`customDetent: height must be a positive number`。

## 示例

```js
const fixed = UISheetPresentationControllerDetent.customDetent({
  identifier: 'summary',
  height: 200,
});
const half = UISheetPresentationControllerDetent.customDetent({
  identifier: 'half',
  resolver: (ctx) => ctx.maximumDetentValue * 0.5,
});
console.log(fixed.identifier, half.identifier);
```

**结果**：控制台输出 `summary half`。

## 对应的 iOS API

`+[UISheetPresentationControllerDetent customDetentWithIdentifier:resolver:]`。当仅传 `height` 时，原生层直接返回这个固定数值。

## 参见

- [`resolvedValueInContext()`](resolvedvalueincontext.md)
- [`UISheetPresentationControllerDetentResolutionContext`](../ui-sheet-presentation-controller-detent-resolution-context.md)
- [`UISheetPresentationController.invalidateDetents()`](../ui-sheet-presentation-controller/invalidatedetents.md)
