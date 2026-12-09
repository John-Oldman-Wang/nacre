---
type: reference
native: "android.location.Location#distanceBetween"
---

# `ALocation.distanceBetween()` 静态方法

**`ALocation.distanceBetween()`** 静态方法算两点之间的距离，以及出发和到达时的方向。不用先建 `ALocation`。

## 语法

```
ALocation.distanceBetween(start, end)
```

### 参数

**`start`**、**`end`**

起点和终点：任何带 `latitude`、`longitude`（度）的对象，比如 `ALocation`，或者 `{ latitude: 31.2304, longitude: 121.4737 }`。成员都按 `Number()` 转换。

### 返回值

一个新的普通对象，每次调用一个：

| 成员 | 意思 |
| --- | --- |
| `distance` | 两点之间的距离，米。和 `start` 上的 [`distanceTo(end)`](distanceto.md) 相同 |
| `initialBearing` | 从起点出发时的方向，度，-180 到 180。和 `start` 上的 [`bearingTo(end)`](bearingto.md) 相同 |
| `finalBearing` | 到达终点时的方向，度，-180 到 180 |

- 方向都从正北顺时针量。沿 WGS84 椭球面上最短的路线走，方向一路在变，所以两个方向一般不相等。
- 结果的精度和 Android 一样是单精度浮点数。
- 只在 JS 里计算，不要权限，不用等页面。
- 在 Pixel 6（Android 17）上验过：上海到北京，`distance` 和 `distanceTo()` 相同，`initialBearing` 和 `bearingTo()` 相同，`finalBearing` 是数。

### 异常

**`TypeError`**

- 参数不到两个：`Failed to execute 'distanceBetween' on 'ALocation': 2 arguments required, but only 1 present.`
- `start` 或 `end` 不是对象：`Failed to execute 'distanceBetween' on 'ALocation': expected an object with latitude and longitude, got null`（`got` 后面是传进来的值）
- `latitude` 或 `longitude` 转出来不是有限数：比如 `Failed to execute 'distanceBetween' on 'ALocation': longitude must be a finite number, got undefined`

## 示例

```js
const shanghai = { latitude: 31.2304, longitude: 121.4737 };
const beijing = { latitude: 39.9042, longitude: 116.4074 };
const { distance, initialBearing, finalBearing } = ALocation.distanceBetween(shanghai, beijing);
console.log(Math.round(distance / 1000), initialBearing.toFixed(1), finalBearing.toFixed(1));
```

**结果**：控制台输出 `1066 -24.1 -27.0`。

## 对应的 Android API

`Location.distanceBetween(double startLatitude, double startLongitude, double endLatitude, double endLongitude, float[] results)`。Java 把结果填进传进去的 `float[]`（`results[0]` 是距离，`results[1]`、`results[2]` 是两个方向），这里返回一个对象。算法和 Java 相同，结果一样。

## 参见

- [`distanceTo()`](distanceto.md)、[`bearingTo()`](bearingto.md)：在一个 `ALocation` 上算
