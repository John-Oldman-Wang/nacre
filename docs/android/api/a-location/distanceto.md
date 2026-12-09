---
type: reference
native: "android.location.Location#distanceTo"
---

# `ALocation`：`distanceTo()` 方法

**`distanceTo()`** 方法返回从这个位置到另一个点的距离，单位米。

## 语法

```
distanceTo(dest)
```

### 参数

**`dest`**

另一个点：任何带 `latitude`、`longitude`（度）的对象，比如另一个 `ALocation`，或者 `{ latitude: 39.9042, longitude: 116.4074 }`。两个成员都按 `Number()` 转换。

### 返回值

数，单位米：沿 WGS84 椭球面上最短的路线，两点之间的距离。

- 只看经纬度，不管高度。
- 结果的精度和 Android 一样是单精度浮点数，大约 7 位有效数字。
- 到同一个点的距离是 0。
- 只在 JS 里计算，不要权限，不用等页面。
- 在 Pixel 6（Android 17）上验过：上海（31.2304, 121.4737）到北京（39.9042, 116.4074）的距离在 1060 公里到 1075 公里之间。

### 异常

**`TypeError`**

- 一个参数都没传：`Failed to execute 'distanceTo' on 'ALocation': 1 argument required, but only 0 present.`
- `dest` 不是对象：`Failed to execute 'distanceTo' on 'ALocation': expected an object with latitude and longitude, got null`（`got` 后面是传进来的值）
- `latitude` 或 `longitude` 转出来不是有限数：比如 `Failed to execute 'distanceTo' on 'ALocation': latitude must be a finite number, got undefined`

## 示例

### 离门店多远

```js
const store = { latitude: 39.9042, longitude: 116.4074 };
const here = new ALocation({ latitude: 31.2304, longitude: 121.4737 });
const meters = here.distanceTo(store);
console.log(meters < 1000 ? Math.round(meters) + ' 米' : (meters / 1000).toFixed(1) + ' 公里');
```

**结果**：控制台输出 `1065.8 公里`。

## 对应的 Android API

`Location.distanceTo(Location dest)`。Java 的 `dest` 必须是 `Location`，这里任何带 `latitude`、`longitude` 的对象都行。算法和 Java 相同，结果一样。

## 参见

- [`bearingTo()`](bearingto.md)：往那个点去的方向
- [`ALocation.distanceBetween()`](distancebetween.md)：不建 `ALocation` 也能算
