---
type: reference
native: "android.os.Build#HOST"
---

# `Build.HOST` 静态属性

**`Build.HOST`** 静态属性是编出这一版系统的那台机器的名字。

## 值

字符串。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 它属于手机上装的这一版系统，App 运行期间不变，没有变化通知。
- 和手机的系统属性 `ro.build.host` 的值相同（电脑上用 `adb shell getprop ro.build.host` 能看到）。

## 示例

```js
console.log(Build.HOST);
```

**结果**：控制台输出它的值。

## 对应的 Android API

`Build.HOST`。

## 参见

- [`Build.USER`](user.md)：编系统的用户名
- [`Build.TIME`](time.md)：编出来的时刻
- [`Build`](../build.md)
