---
type: reference
native: "-[UISheetPresentationController animateChanges:]"
---

# `UISheetPresentationController`：`animateChanges()` 方法

**`animateChanges()`** 方法在同一个抽屉过渡动画里同步执行回调函数中的属性修改（例如切换 [`selectedDetentIdentifier`](selecteddetentidentifier.md) 或调用 [`invalidateDetents()`](invalidatedetents.md)）。

## 语法

```
animateChanges(changes)
```

### 参数

**`changes`**

无参数的同步回调函数。

### 返回值

无（`undefined`）。

### 异常

**`TypeError`**

- `changes` 不是函数：`animateChanges: changes must be a function`。

如果 `changes` 回调自身抛出异常，该异常会直接向上抛出。

## 示例

```js
const sheet = modal.sheetPresentationController;
if (sheet) {
  sheet.animateChanges(() => {
    sheet.selectedDetentIdentifier = 'com.apple.UIKit.large';
  });
}
```

**效果**：抽屉带着系统过渡动画切换高度。

## 对应的 iOS API

`-[UISheetPresentationController animateChanges:]`。

## 参见

- [`selectedDetentIdentifier`](selecteddetentidentifier.md)
- [`invalidateDetents()`](invalidatedetents.md)
