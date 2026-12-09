---
type: reference
native: "android.location.LocationManager#hasProvider"
---

# `LocationManager`：`hasProvider()` 方法

**`hasProvider()`** 方法返回这台手机上有没有某个定位来源，不管它现在开没开。

> **注意**：从 Android 12 起才有这个方法。Android 11 上没有它：`'hasProvider' in manager` 是 `false`。Android 11 上用 [`getProviders()`](getproviders.md) 查。

## 语法

```
hasProvider(provider)
```

### 参数

**`provider`**

定位来源的名字，比如 `'gps'`。按 `String()` 转成字符串，`null` 和 `undefined` 当作空串。

### 返回值

布尔值。手机上有这个来源是 `true`，没有是 `false`。

- 在 Pixel 6（Android 17）上，`hasProvider('passive')` 是 `true`，一个编出来的名字是 `false`。
- 不要权限，没有定位权限时也能调。

### 异常

**`TypeError`**

一个参数都没传：`Failed to execute 'hasProvider' on 'LocationManager': 1 argument required, but only 0 present.`

名字是空串（`null` 和 `undefined` 也算）：`Failed to execute 'hasProvider' on 'LocationManager': the provider name is empty`

名字不是空串、但这台手机没有这个来源时不抛，返回 `false`。

## 示例

```js
const manager = application.locationManager;
const fused = LocationManager.FUSED_PROVIDER;
if (manager.hasProvider !== undefined && fused !== undefined) {
  console.log(manager.hasProvider(fused) ? '有综合定位' : '没有综合定位');
}
```

**结果**：Android 12 起，控制台按这台手机有没有 `'fused'` 输出其中一句；Android 11 上什么都不输出。

## 对应的 Android API

`LocationManager.hasProvider(String provider)`，Android 12（API 31）加入。

## 参见

- [`getProviders()`](getproviders.md)：全部的来源
- [`isProviderEnabled()`](isproviderenabled.md)：某一个来源开没开
