---
type: reference
native: "android.location.Location#getLongitude"
---

# `ALocation`：`longitude` 属性

**`longitude`** 只读属性是位置的经度，单位度。

## 值

数，单位度。经过英国格林尼治的本初子午线是 0，往东是正数，往西是负数，范围是 -180 到 180。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 位置建好之后不变。
- 系统给的位置：用的是 WGS84 坐标系，就是 GPS 用的坐标系。
- 用 [`new ALocation()`](constructor.md) 建的：是 `init.longitude`，没给是 0。构造时不检查范围。

## 示例

```js
const place = new ALocation({ latitude: 31.2304, longitude: 121.4737 });
console.log(place.longitude >= 0 ? '东经 ' + place.longitude : '西经 ' + -place.longitude);
```

**结果**：控制台输出 `东经 121.4737`。

## 对应的 Android API

`Location.getLongitude()`。

## 参见

- [`latitude`](latitude.md)
- [`accuracy`](accuracy.md)：这个经纬度有多准
