---
type: reference
native: "android.os.Build#TIME"
---

# `Build.TIME` 静态属性

**`Build.TIME`** 静态属性是这一版系统编出来的时刻。

## 值

一个整数，单位毫秒，从 1970 年 1 月 1 日（UTC）算起，和 `Date.now()` 同一种时间。`new Date(Build.TIME)` 就是那个时刻。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 它属于手机上装的这一版系统，App 运行期间不变，没有变化通知。
- 除以 1000 是手机的系统属性 `ro.build.date.utc` 的值（单位秒，电脑上用 `adb shell getprop ro.build.date.utc` 能看到）。

## 示例

```js
console.log(new Date(Build.TIME).toISOString());
```

**结果**：控制台输出这一版系统编出来的时刻，比如 `2026-03-05T12:00:00.000Z` 这样的写法。

## 对应的 Android API

`Build.TIME`。Java 是 `long`，这里是数。

## 参见

- [`Build.fingerprintedPartitions`](fingerprintedpartitions.md)：各个分区编出来的时刻
- [`Build`](../build.md)
