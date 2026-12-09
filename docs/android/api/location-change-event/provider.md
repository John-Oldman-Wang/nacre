---
type: reference
native: "android.location.LocationManager#requestLocationUpdates"
---

# `LocationChangeEvent`：`provider` 属性

**`provider`** 属性是送来这些位置的定位来源的名字：调用 [`requestLocationUpdates()`](../location-manager/requestlocationupdates.md) 时给的那个，比如 `'gps'`。

## 值

字符串。

- 只读。给它赋值抛 `TypeError`。
- 同时收几个来源时，用它区分是哪个来源的位置。
- 在 Pixel 6（Android 17）上验过：收 `'gps'` 时，它是 `'gps'`。
- 用 [`new`](constructor.md) 创建时必须给。

## 示例

```js
const manager = application.locationManager;
manager.addEventListener('locationchange', (e) => {
  if (e.provider === LocationManager.GPS_PROVIDER) console.log('卫星定位的位置');
  else console.log('来自', e.provider);
});
```

**效果**：同时收 `'gps'` 和 `'network'` 时，`'gps'` 的位置送来时输出 `卫星定位的位置`，`'network'` 的输出 `来自 network`。

## 对应的 Android API

Java 的 `onLocationChanged()` 不带来源名，要靠每个来源用一个 listener 区分；这里事件上带着请求时给的来源名。

## 参见

- [`locations`](locations.md)
- [`LocationChangeEvent`](../location-change-event.md)
