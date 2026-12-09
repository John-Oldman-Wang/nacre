---
type: reference
native: "android.location.LocationManager#FUSED_PROVIDER"
---

# `LocationManager.FUSED_PROVIDER` 静态属性

**`LocationManager.FUSED_PROVIDER`** 静态属性是综合定位这个定位来源的名字：`'fused'`。这个来源由系统综合卫星、基站、Wi-Fi 和手机上的传感器给出位置。

> **注意**：从 Android 12 起才有这个属性。Android 11 上 `LocationManager` 没有它：`'FUSED_PROVIDER' in LocationManager` 是 `false`，读到 `undefined`。

## 值

字符串 `'fused'`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 不会变，没有变化通知。
- 在 Pixel 6（Android 17）上读到 `'fused'`。
- 有这个名字不等于手机上有这个来源。用之前先用 [`hasProvider()`](hasprovider.md) 查。

## 示例

```js
const manager = application.locationManager;
const fused = LocationManager.FUSED_PROVIDER;
const provider = fused !== undefined && manager.getProviders().includes(fused) ? fused : LocationManager.GPS_PROVIDER;
console.log('用', provider, '定位');
```

**结果**：手机上有综合定位时输出 `用 fused 定位`，没有时（包括 Android 11）输出 `用 gps 定位`。

## 对应的 Android API

`LocationManager.FUSED_PROVIDER`，Android 12（API 31）加入。

## 参见

- [`LocationManager`](../location-manager.md#定位来源)：几种定位来源
- [`hasProvider()`](hasprovider.md)
