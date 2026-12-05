---
type: reference
native: "android.content.res.Configuration#screenHeightDp"
---

# `Configuration`：`screenHeight` 属性

**`screenHeight`** 只读属性是页面能用的高度，单位是 [dp](../units.md)。

## 值

整数（dp），或者 `null`（系统没有给出）。

- 只读。给它赋值抛 `TypeError`。
- 是页面能用的高度，不一定是整块屏幕：分屏时是页面所在那一块的高度。
- 变了页面上派发 [`configurationchange`](../activity/configurationchange-event.md)，重新读 [`activity.configuration`](../activity/configuration.md) 才拿得到新值。
- 在 Pixel 6（Android 17）上竖着全屏时是 914 dp；分屏、在上半或者下半时是 452 dp，把分隔条往下拖之后下半是 313 dp。
- 竖屏时比 [`screenWidth`](screenwidth.md) 大。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const c = e.activity.configuration;
  if (c.screenWidth === null || c.screenHeight === null) return;
  console.log('宽高比', (c.screenHeight / c.screenWidth).toFixed(2));
});
```

**效果**：在 Pixel 6 上竖着全屏，输出 `宽高比 2.22`。

## 对应的 Android API

`Configuration.screenHeightDp`。`SCREEN_HEIGHT_DP_UNDEFINED` 写成 `null`。

## 参见

- [`screenWidth`](screenwidth.md)
- [`Configuration`](../configuration.md)
- [单位](../units.md)
