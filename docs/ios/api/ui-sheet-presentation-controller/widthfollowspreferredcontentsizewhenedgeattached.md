---
type: reference
native: UISheetPresentationController.widthFollowsPreferredContentSizeWhenEdgeAttached
---

# `UISheetPresentationController`：`widthFollowsPreferredContentSizeWhenEdgeAttached` 属性

**`widthFollowsPreferredContentSizeWhenEdgeAttached`** 属性控制在卡片贴底以抽屉样式显示时，卡片宽度是否跟随容器/页面首选宽度，而不是撑满整个屏幕宽度。

## 值

布尔值，默认 `false`。可读，可写。

## 示例

```js
const sheet = modal.sheetPresentationController;
if (sheet) {
  sheet.prefersEdgeAttachedInCompactHeight = true;
  sheet.widthFollowsPreferredContentSizeWhenEdgeAttached = true;
}
```

**效果**：开启贴底抽屉时，允许抽屉宽度跟随内容首选尺寸收缩。

## 对应的 iOS API

`UISheetPresentationController.widthFollowsPreferredContentSizeWhenEdgeAttached`。

## 参见

- [`prefersEdgeAttachedInCompactHeight`](prefersedgeattachedincompactheight.md)
- [`UISheetPresentationController`](../ui-sheet-presentation-controller.md)
