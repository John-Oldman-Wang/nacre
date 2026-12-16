---
type: reference
native: "-[UISheetPresentationControllerDetent resolvedValueInContext:]"
---

# `UISheetPresentationControllerDetent`：`resolvedValueInContext()` 方法

**`resolvedValueInContext()`** 方法按给的上下文解析这个档位的高度，需要 iOS 16+。

## 语法

```
resolvedValueInContext(context)
```

### 参数

**`context`**

[`UISheetPresentationControllerDetentResolutionContext`](../ui-sheet-presentation-controller-detent-resolution-context.md) 对象，通常来自另一个自定义档位的 `resolver` 回调参数。

### 返回值

数（单位 [pt](../units.md)），或者 `null`。如果这个档位在这个上下文里不生效（比如横向紧凑高度下的 `mediumDetent()`，或动态档位的 `resolver` 返回了 `null`），返回 `null`。

### 异常

**`TypeError`**

- `context` 不是原生对象或不是 `UISheetPresentationControllerDetentResolutionContext`。

## 示例

```js
const fixed = UISheetPresentationControllerDetent.customDetent({ height: 180 });
const probe = UISheetPresentationControllerDetent.customDetent({
  resolver: (context) => {
    const h = fixed.resolvedValueInContext(context);
    return h === null ? 200 : h + 40;
  },
});
console.log(probe.identifier.length > 0);
```

**结果**：抽屉布局计算 `probe` 的高度时，会在同一上下文里读到 `fixed` 的解析结果 `180`，然后返回 `220`。

## 对应的 iOS API

`-[UISheetPresentationControllerDetent resolvedValueInContext:]`。当系统返回 UIKit 的 `UISheetPresentationControllerDetentInactive` 哨兵值时，这里转成 JS 的 `null`。

## 参见

- [`customDetent()`](customdetent.md)
- [`UISheetPresentationControllerDetentResolutionContext`](../ui-sheet-presentation-controller-detent-resolution-context.md)
