---
type: reference
native: "android.graphics.drawable.BitmapDrawable#setAutoMirrored"
---

# `BitmapDrawable`：`isAutoMirrored` 属性

**`isAutoMirrored`** 属性表示用着它的视图从右往左排时，是否把图左右翻过来画。箭头、返回这类有方向的图标打开它，在阿拉伯语、希伯来语这类从右往左写的界面里指向另一边。

## 值

布尔值。

- 可读：是。
- 可写：是。随时能写，和 `BitmapDrawable` 有没有用在视图上无关。
- 默认值：`false`。
- `true`：视图的 [`layoutDirection`](../view/layoutdirection.md) 算出来是从右往左时（写了 `'rtl'`，或者跟着从右往左写的系统语言），图左右翻过来画；从左往右时照原样画。
- `false`：不管方向，都照原样画。
- 同一个 `BitmapDrawable` 用在几个视图上时，每个视图按自己的方向决定翻不翻。
- 只有 JS 自己会改它，所以没有变化事件。
- 翻转在屏幕上的效果**未在真机验证**。

### 写错时

不报错。值按真假值转成布尔：`0` 得到 `false`，`'false'` 得到 `true`。

## 示例

```js
async function backButton() {
  // 文件在项目的 assets/images/arrow-back.png，箭头朝左
  const bitmap = await AImageDecoder.decodeBitmap('images/arrow-back.png');
  const arrow = new BitmapDrawable(bitmap);
  arrow.isAutoMirrored = true;
  const button = new ImageView();
  button.drawable = arrow;
  button.layoutDirection = 'rtl';
  console.log(arrow.isAutoMirrored);
}
backButton();
```

**效果**：控制台输出 `true`。`button` 放进页面后，箭头左右翻过来，朝右。**未在真机验证。**

## 对应的 Android API

`BitmapDrawable.setAutoMirrored(boolean)` 和 `isAutoMirrored()`。

## 参见

- [`View`：`layoutDirection`](../view/layoutdirection.md)：视图按哪个方向排版
- [`RippleDrawable`：`isAutoMirrored`](../ripple-drawable/isautomirrored.md)
- [`AnimatedImageDrawable`：`isAutoMirrored`](../animated-image-drawable/isautomirrored.md)
