---
type: reference
native: "+[UISheetPresentationControllerDetent largeDetent]"
---

# `UISheetPresentationControllerDetent.largeDetent()` 静态方法

**`largeDetent()`** 静态方法返回系统预设的全屏卡片高度档位。

## 语法

```
UISheetPresentationControllerDetent.largeDetent()
```

### 参数

无。

### 返回值

[`UISheetPresentationControllerDetent`](../ui-sheet-presentation-controller-detent.md)，`identifier` 是 `'com.apple.UIKit.large'`。

### 异常

无。

## 示例

```js
const large = UISheetPresentationControllerDetent.largeDetent();
console.log(large.identifier);
```

**结果**：控制台输出 `com.apple.UIKit.large`。

## 对应的 iOS API

`+[UISheetPresentationControllerDetent largeDetent]`。

## 参见

- [`mediumDetent()`](mediumdetent.md)
- [`customDetent()`](customdetent.md)
