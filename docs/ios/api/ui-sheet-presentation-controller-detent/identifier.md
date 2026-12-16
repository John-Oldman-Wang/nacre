---
type: reference
native: UISheetPresentationControllerDetent.identifier
---

# `UISheetPresentationControllerDetent`：`identifier` 属性

**`identifier`** 属性是这个档位的编号字符串。

## 值

字符串。只读，给它赋值抛 `TypeError`。

- [`mediumDetent()`](mediumdetent.md) 是 `'com.apple.UIKit.medium'`。
- [`largeDetent()`](largedetent.md) 是 `'com.apple.UIKit.large'`。
- [`customDetent()`](customdetent.md) 传了 `identifier` 就是传的值；没传由系统自动分配默认编号。

## 示例

```js
console.log(UISheetPresentationControllerDetent.mediumDetent().identifier);
console.log(UISheetPresentationControllerDetent.largeDetent().identifier);
```

**结果**：控制台输出 `com.apple.UIKit.medium` 和 `com.apple.UIKit.large`。

## 对应的 iOS API

`UISheetPresentationControllerDetent.identifier`。

## 参见

- [`UISheetPresentationController.selectedDetentIdentifier`](../ui-sheet-presentation-controller/selecteddetentidentifier.md)
- [`UISheetPresentationController.largestUndimmedDetentIdentifier`](../ui-sheet-presentation-controller/largestundimmeddetentidentifier.md)
