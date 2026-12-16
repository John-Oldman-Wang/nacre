---
type: reference
native: "+[UISheetPresentationControllerDetent mediumDetent]"
---

# `UISheetPresentationControllerDetent.mediumDetent()` 静态方法

**`mediumDetent()`** 静态方法返回系统预设的半屏高度档位。

## 语法

```
UISheetPresentationControllerDetent.mediumDetent()
```

### 参数

无。

### 返回值

[`UISheetPresentationControllerDetent`](../ui-sheet-presentation-controller-detent.md)，`identifier` 是 `'com.apple.UIKit.medium'`。在竖屏紧凑高度（例如横屏 iPhone）中这个档位不生效。

### 异常

无。

## 示例

```js
const medium = UISheetPresentationControllerDetent.mediumDetent();
console.log(medium.identifier);
```

**结果**：控制台输出 `com.apple.UIKit.medium`。

## 对应的 iOS API

`+[UISheetPresentationControllerDetent mediumDetent]`。

## 参见

- [`largeDetent()`](largedetent.md)
- [`customDetent()`](customdetent.md)
