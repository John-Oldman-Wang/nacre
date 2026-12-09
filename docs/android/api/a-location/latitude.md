---
type: reference
native: "android.location.Location#getLatitude"
---

# `ALocation`：`latitude` 属性

**`latitude`** 只读属性是位置的纬度，单位度。

## 值

数，单位度。赤道是 0，往北是正数，往南是负数，北极是 90，南极是 -90。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 位置建好之后不变。
- 系统给的位置：用的是 WGS84 坐标系，就是 GPS 用的坐标系。
- 用 [`new ALocation()`](constructor.md) 建的：是 `init.latitude`，没给是 0。构造时不检查范围。

## 示例

```js
const place = new ALocation({ latitude: 31.2304, longitude: 121.4737 });
console.log(place.latitude >= 0 ? '北纬 ' + place.latitude : '南纬 ' + -place.latitude);
```

**结果**：控制台输出 `北纬 31.2304`。

## 对应的 Android API

`Location.getLatitude()`。

## 参见

- [`longitude`](longitude.md)
- [`accuracy`](accuracy.md)：这个经纬度有多准
