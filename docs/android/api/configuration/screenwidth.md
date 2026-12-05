---
type: reference
native: "android.content.res.Configuration#screenWidthDp"
---

# `Configuration`：`screenWidth` 属性

**`screenWidth`** 只读属性是页面能用的宽度，单位是 [dp](../units.md)。

## 值

整数（dp），或者 `null`（系统没有给出）。

- 只读。给它赋值抛 `TypeError`。
- 是页面能用的宽度，不一定是整块屏幕：分屏时是页面所在那一块的宽度。
- 转屏后宽和高互换，分屏、拖分隔条后也会变。变了页面上派发 [`configurationchange`](../activity/configurationchange-event.md)，重新读 [`activity.configuration`](../activity/configuration.md) 才拿得到新值。
- 在 Pixel 6（Android 17）上竖着全屏时是 411 dp；分屏、在上半或者下半时也是 411 dp。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const width = e.activity.configuration.screenWidth;
  if (width === null) return;
  const columns = width >= 600 ? 3 : 2;
  console.log('每行放', columns, '个');
});
```

**效果**：在 Pixel 6 上竖着拿，输出 `每行放 2 个`。

## 对应的 Android API

`Configuration.screenWidthDp`。`SCREEN_WIDTH_DP_UNDEFINED` 写成 `null`。

## 参见

- [`screenHeight`](screenheight.md)、[`smallestScreenWidth`](smallestscreenwidth.md)
- [`Configuration`](../configuration.md)
- [单位](../units.md)
