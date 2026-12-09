---
type: reference
native: "android.location.Location#getTime"
---

# `ALocation`：`time` 属性

**`time`** 只读属性是定位的时刻：1970 年 1 月 1 日（UTC）起的毫秒数，和 `Date.now()` 同一个钟。

## 值

数，单位毫秒。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 位置建好之后不变。
- 系统给的位置：是这个位置定出来的时刻。在 Pixel 6（Android 17）上验过：`getCurrentLocation()` 刚给的位置，`time` 和 `Date.now()` 相差不到 60 秒。
- 用 [`new ALocation()`](constructor.md) 建的：是 `init.time`，没给是 0。
- 这是手机的日期时间，用户或网络改了手机的时间，它就跟着跳。要算位置是多久以前定的，用 [`elapsedRealtime`](elapsedrealtime.md)，它不受改时间影响。

## 示例

```js
application.locationManager.getCurrentLocation(LocationManager.GPS_PROVIDER).then((location) => {
  if (location === null) return;
  console.log('定位于', new Date(location.time).toISOString());
});
```

**效果**：有了精确位置的权限之后，控制台输出定位的时刻，比如 `定位于 2026-12-08T09:30:12.000Z`（UTC）。

## 对应的 Android API

`Location.getTime()`。

## 参见

- [`elapsedRealtime`](elapsedrealtime.md)：算位置有多旧时用它
