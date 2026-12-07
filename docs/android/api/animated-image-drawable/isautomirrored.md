---
type: reference
native: "android.graphics.drawable.AnimatedImageDrawable#setAutoMirrored"
---

# `AnimatedImageDrawable`：`isAutoMirrored` 属性

**`isAutoMirrored`** 属性表示显示这张动图的视图从右往左排时，是否把动图左右翻过来画。有方向的动图（比如朝前走的箭头）打开它，在阿拉伯语、希伯来语这类从右往左写的界面里朝另一边。

## 值

布尔值。

- 可读：是。
- 可写：是。随时能写，没写进任何视图时也能写。
- 默认值：`false`。
- `true`：显示它的视图的 [`layoutDirection`](../view/layoutdirection.md) 算出来是从右往左时（写了 `'rtl'`，或者跟着从右往左写的系统语言），动图左右翻过来画；从左往右时照原样画。
- `false`：不管方向，都照原样画。
- 一张动图只有一个 `isAutoMirrored`，和 [`repeatCount`](repeatcount.md) 一样，用着它的每个视图共用。翻不翻由每个视图按自己的方向决定：同一张动图可以在一个视图里翻过来、在另一个视图里照原样画。
- 只有 JS 自己会改它，所以没有变化事件。
- 翻转在屏幕上的效果**未在真机验证**。

### 写错时

不报错。值按真假值转成布尔：`0` 得到 `false`，`'false'` 得到 `true`。

## 示例

```js
async function walkingArrow() {
  // 文件在项目的 assets/images/arrow.gif，箭头朝右走
  const d = await AImageDecoder.decodeDrawable('images/arrow.gif');
  if (d instanceof AnimatedImageDrawable) {
    d.isAutoMirrored = true;
    console.log(d.isAutoMirrored);
  }
}
walkingArrow();
```

**效果**：控制台输出 `true`。这张动图写进一个 `layoutDirection` 是 `'rtl'` 的视图后，箭头朝左走。翻转**未在真机验证**。

## 对应的 Android API

`AnimatedImageDrawable.setAutoMirrored(boolean)` 和 `isAutoMirrored()`。

## 参见

- [`View`：`layoutDirection`](../view/layoutdirection.md)：视图按哪个方向排版
- [`BitmapDrawable`：`isAutoMirrored`](../bitmap-drawable/isautomirrored.md)：静态图的同一个属性
