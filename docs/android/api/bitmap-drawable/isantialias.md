---
type: reference
native: "android.graphics.drawable.BitmapDrawable#setAntiAlias"
---

# `BitmapDrawable`：`isAntiAlias` 属性

**`isAntiAlias`** 属性表示图被旋转、斜着画时，是否把图的边缘画得平滑。

## 值

布尔值。

- 可读：是。
- 可写：是。随时能写，和 `BitmapDrawable` 有没有用在视图上无关。
- 默认值：`false`。
- `true`：斜着的边缘画得平滑。
- `false`：斜着的边缘能看到一级一级的锯齿。
- 只在图转了不是 90 度倍数的角度、或者被斜着拉时才有区别，比如视图的 [`rotation`](../view/rotation.md) 是 8 度。
- 只管图的四条边，不管图里面：图里面缩放时平不平滑，看 [`isFilterBitmap`](isfilterbitmap.md)。
- 只有 JS 自己会改它，所以没有变化事件。
- 各取值在屏幕上的效果**未在真机验证**。

### 写错时

不报错。值按真假值转成布尔：`0` 得到 `false`，`'false'` 得到 `true`。

## 示例

```js
async function tiltedPhoto() {
  // 文件在项目的 assets/images/photo.jpg
  const bitmap = await AImageDecoder.decodeBitmap('images/photo.jpg');
  const photo = new BitmapDrawable(bitmap);
  photo.isAntiAlias = true;
  const card = new ImageView();
  card.drawable = photo;
  card.rotation = 8;
  console.log(photo.isAntiAlias);
}
tiltedPhoto();
```

**效果**：控制台输出 `true`。`card` 放进页面后，照片斜着 8 度，四条边是平滑的斜线，没有锯齿。**未在真机验证。**

## 对应的 Android API

`BitmapDrawable.setAntiAlias(boolean)` 和 `hasAntiAlias()`。

## 参见

- [`isFilterBitmap`](isfilterbitmap.md)：缩放时是否插值
- [`View`：`rotation`](../view/rotation.md)：把视图转一个角度
