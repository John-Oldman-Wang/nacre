---
type: reference
native: "android.location.Location#Location(java.lang.String)"
---

# `ALocation()` 构造函数

**`ALocation()`** 构造函数用经纬度和其他量创建一个 [`ALocation`](../a-location.md)。

## 语法

```
new ALocation()
new ALocation({ latitude, longitude })
new ALocation({ provider, latitude, longitude, time, elapsedRealtime, altitude, accuracy, verticalAccuracy, bearing, bearingAccuracy, speed, speedAccuracy, elapsedRealtimeUncertainty, mslAltitude, mslAltitudeAccuracy, isMock })
```

### 参数

**`init`**

可选。一个对象，成员都可以不给。整个不传、传 `null` 或 `undefined` 时，建出的位置在纬度 0、经度 0，别的成员都是默认值。

**`init.provider`**

定位来源的名字。按 `String()` 转成字符串。不给、给 `null` 或 `undefined` 时是 `null`。

**`init.latitude`**、**`init.longitude`**

纬度、经度，单位度。按 `Number()` 转换，不给是 0。不检查范围。

**`init.time`**

定位的时刻，1970 年 1 月 1 日（UTC）起的毫秒数。按 `Number()` 转换，不给是 0。

**`init.elapsedRealtime`**

定位的时刻，单位毫秒，和 [`performance.now()`](../performance/now.md) 同一个钟。原样保存，不换算。

**`init.altitude`**、**`init.accuracy`**、**`init.verticalAccuracy`**、**`init.bearing`**、**`init.bearingAccuracy`**、**`init.speed`**、**`init.speedAccuracy`**、**`init.elapsedRealtimeUncertainty`**、**`init.mslAltitude`**、**`init.mslAltitudeAccuracy`**

对应同名的属性，单位见各属性的页面。按 `Number()` 转换。不给、给 `null` 或 `undefined` 时，那个属性是 `null`。不检查范围。

`mslAltitude` 和 `mslAltitudeAccuracy` 从 Android 14 起才有；更老的系统上给了也不起作用，建出的位置没有这两个属性。

**`init.isMock`**

是不是模拟的位置。按 `Boolean()` 转换，不给是 `false`。

### 返回值

一个新的 `ALocation`，冻结的。

### 异常

**`TypeError`**

- `init` 不是对象，比如一个字符串：`Failed to construct 'ALocation': init must be an object, got "abc"`
- 数值成员转出来不是有限数：比如 `Failed to construct 'ALocation': init.latitude must be a finite number, got NaN`

## 示例

### 只给经纬度

```js
const place = new ALocation({ latitude: 31.2304, longitude: 121.4737 });
console.log(place.latitude, place.longitude, place.provider, place.accuracy, place.time, place.isMock);
```

**结果**：控制台输出 `31.2304 121.4737 null null 0 false`。

### 测试处理位置的代码

```js
/** @param {ALocation} location */
function describe(location) {
  return location.accuracy !== null && location.accuracy <= 20 ? '准' : '不准';
}

console.log(describe(new ALocation({ latitude: 31.2, longitude: 121.5, accuracy: 8 })));
console.log(describe(new ALocation({ latitude: 31.2, longitude: 121.5, accuracy: 300 })));
console.log(describe(new ALocation({ latitude: 31.2, longitude: 121.5 })));
```

**结果**：控制台输出 `准`、`不准`、`不准`。

### 写错时

```js
try {
  new ALocation({ latitude: Number('north') });
} catch (err) {
  console.log(err instanceof TypeError);
}
```

**结果**：控制台输出 `true`。

## 对应的 Android API

`new Location(String provider)`，再用 `setLatitude()`、`setAccuracy()` 这些 setter 设各个量。这里一次在 `init` 里给全，建好之后不能改。Java 的 `setElapsedRealtimeNanos()` 收开机以来的纳秒，这里的 `elapsedRealtime` 是 `performance.now()` 的钟上的毫秒。

## 参见

- [`ALocation`](../a-location.md)
- [`distanceTo()`](distanceto.md)：算两点之间的距离
