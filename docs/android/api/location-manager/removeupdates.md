---
type: reference
native: "android.location.LocationManager#removeUpdates"
---

# `LocationManager`：`removeUpdates()` 方法

**`removeUpdates()`** 方法让一个定位来源停止送位置：停掉 [`requestLocationUpdates()`](requestlocationupdates.md) 开始的持续定位。

## 语法

```
removeUpdates(provider)
```

### 参数

**`provider`**

定位来源的名字，比如 `'gps'`。按 `String()` 转成字符串，`null` 和 `undefined` 当作空串。

### 返回值

无（`undefined`）。

- 调用之后，这个来源不再派发 [`locationchange`](locationchange-event.md)。别的来源照常。
- 这个来源没在收位置时什么都不做，不抛。这台手机没有的名字也一样。
- 不要权限。
- 在 Pixel 6（Android 17）上验过：`removeUpdates('gps')` 之后，测试用的位置再改，2.5 秒内没有收到 `locationchange`；对没在收的 `'network'` 调用不抛。

### 异常

**`TypeError`**

一个参数都没传：`Failed to execute 'removeUpdates' on 'LocationManager': 1 argument required, but only 0 present.`

## 示例

```js
const manager = application.locationManager;
manager.requestLocationUpdates(LocationManager.GPS_PROVIDER, { interval: 1000 });
setTimeout(() => {
  manager.removeUpdates(LocationManager.GPS_PROVIDER);
  console.log('不再收位置了');
}, 30000);
```

**效果**：有了精确位置的权限之后，持续收 30 秒位置，然后停下，控制台输出 `不再收位置了`。

## 对应的 Android API

`LocationManager.removeUpdates(LocationListener listener)`。Java 按 listener 停，这里按来源名停。

## 参见

- [`requestLocationUpdates()`](requestlocationupdates.md)
- [`locationchange`](locationchange-event.md)
