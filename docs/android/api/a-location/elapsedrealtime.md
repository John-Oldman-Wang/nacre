---
type: reference
native: "android.location.Location#getElapsedRealtimeNanos"
---

# `ALocation`：`elapsedRealtime` 属性

**`elapsedRealtime`** 只读属性是定位的时刻，单位毫秒，和 [`performance.now()`](../performance/now.md) 用同一个时钟。拿 `performance.now()` 减去它，就是这个位置是多少毫秒以前定的。

## 值

数，单位毫秒；或者 `null`：没有这个时刻。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 位置建好之后不变。
- 系统给的位置：一般有这个值。在 Pixel 6（Android 17）上验过：`getCurrentLocation()` 刚给的位置，`elapsedRealtime` 和 `performance.now()` 相差不到 60 秒。
- 用 [`new ALocation()`](constructor.md) 建的：是 `init.elapsedRealtime`，原样保存；没给是 `null`。
- `performance.now()` 从 App 的进程启动时算起，所以在进程启动之前定的位置（比如 [`getLastKnownLocation()`](../location-manager/getlastknownlocation.md) 给的旧位置），这个数是负的。照样可以拿来相减。
- 和 [`time`](time.md) 不同，它不受用户或网络改手机时间的影响。算位置有多旧，用它。

## 示例

### 只用 2 分钟以内的位置

```js
const manager = application.locationManager;
const last = manager.getLastKnownLocation(LocationManager.GPS_PROVIDER);
const fresh = last !== null && last.elapsedRealtime !== null && performance.now() - last.elapsedRealtime < 120000;
console.log(fresh ? '上一次的位置还新，直接用' : '要重新定位');
```

**效果**：有了精确位置的权限之后，上一次的位置是 2 分钟以内定的时，输出 `上一次的位置还新，直接用`；没有位置或者更旧时，输出 `要重新定位`。

## 对应的 Android API

`Location.getElapsedRealtimeNanos()`。Java 给的是开机以来的纳秒，这里换成了 `performance.now()` 的钟上的毫秒，可以直接和 `performance.now()` 相减。Java 的 0（没有设）写成 `null`。

## 参见

- [`elapsedRealtimeUncertainty`](elapsedrealtimeuncertainty.md)：这个时刻的误差
- [`time`](time.md)：用日期时间表示的定位时刻
- [`performance.now()`](../performance/now.md)
