---
type: reference
native: "android.location.Location#getProvider"
---

# `ALocation`：`provider` 属性

**`provider`** 只读属性是给出这个位置的定位来源的名字，比如 `'gps'`。

## 值

字符串，或者 `null`：不知道是哪个来源。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 位置建好之后不变。
- 系统给的位置：是定出这个位置的来源。在 Pixel 6（Android 17）上验过：`getCurrentLocation('gps')` 给的位置，`provider` 是 `'gps'`。
- 用 [`new ALocation()`](constructor.md) 建的：是 `init.provider`；没给是 `null`。

几种来源的名字见 [`LocationManager`](../location-manager.md#定位来源)。

## 示例

```js
const place = new ALocation({ provider: LocationManager.GPS_PROVIDER, latitude: 31.2304, longitude: 121.4737 });
console.log(place.provider, new ALocation().provider);
```

**结果**：控制台输出 `gps null`。

## 对应的 Android API

`Location.getProvider()`。

## 参见

- [`LocationManager`](../location-manager.md#定位来源)：几种定位来源
- [`isMock`](ismock.md)：是不是模拟的位置
