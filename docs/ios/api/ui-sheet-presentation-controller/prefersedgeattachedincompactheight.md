---
type: reference
native: UISheetPresentationController.prefersEdgeAttachedInCompactHeight
---

# `UISheetPresentationController`：`prefersEdgeAttachedInCompactHeight` 属性

**`prefersEdgeAttachedInCompactHeight`** 属性控制当容器垂直方向空间紧凑时（例如横屏 iPhone），卡片是否继续作为贴着底边的抽屉显示，而不是铺满整屏。

## 值

布尔值，默认 `false`。可读，可写。

## 示例

```js
const sheet = modal.sheetPresentationController;
if (sheet) {
  sheet.prefersEdgeAttachedInCompactHeight = true;
}
```

**效果**：横屏手机上弹窗依然保留底部抽屉形态，而不是切换成全屏覆盖。

## 对应的 iOS API

`UISheetPresentationController.prefersEdgeAttachedInCompactHeight`。

## 参见

- [`widthFollowsPreferredContentSizeWhenEdgeAttached`](widthfollowspreferredcontentsizewhenedgeattached.md)
- [`UISheetPresentationController`](../ui-sheet-presentation-controller.md)
