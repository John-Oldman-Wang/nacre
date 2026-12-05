---
type: reference
native: "android.content.res.Configuration#smallestScreenWidthDp"
---

# `Configuration`：`smallestScreenWidth` 属性

**`smallestScreenWidth`** 只读属性是横、竖两种朝向下页面能用的宽度里较小的那个，单位是 [dp](../units.md)。它不随转屏改变，适合拿来判断设备是手机还是更大的屏幕。

## 值

整数（dp），或者 `null`（系统没有给出）。

- 只读。给它赋值抛 `TypeError`。
- 竖屏时等于 [`screenWidth`](screenwidth.md)。
- 在 Pixel 6（Android 17）上是 411 dp。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const smallest = e.activity.configuration.smallestScreenWidth;
  console.log(smallest !== null && smallest >= 600 ? '大屏' : '手机');
});
```

**效果**：在 Pixel 6 上输出 `手机`。

## 对应的 Android API

`Configuration.smallestScreenWidthDp`。`SMALLEST_SCREEN_WIDTH_DP_UNDEFINED` 写成 `null`。

## 参见

- [`screenWidth`](screenwidth.md)
- [`Configuration`](../configuration.md)
