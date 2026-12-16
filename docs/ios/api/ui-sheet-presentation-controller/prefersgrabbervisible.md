---
type: reference
native: UISheetPresentationController.prefersGrabberVisible
---

# `UISheetPresentationController`：`prefersGrabberVisible` 属性

**`prefersGrabberVisible`** 属性控制抽屉卡片顶部是否显示一条横线形状的拖动抓手条。

## 值

布尔值，默认 `false`。可读，可写。

## 示例

```js
const sheet = modal.sheetPresentationController;
if (sheet) {
  sheet.prefersGrabberVisible = true;
}
```

**效果**：卡片顶部中央显示系统样式的拖动提示条。

## 对应的 iOS API

`UISheetPresentationController.prefersGrabberVisible`。

## 参见

- [`UISheetPresentationController`](../ui-sheet-presentation-controller.md)
