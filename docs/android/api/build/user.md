---
type: reference
native: "android.os.Build#USER"
---

# `Build.USER` 静态属性

**`Build.USER`** 静态属性是编出这一版系统的用户名。

## 值

字符串。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 它属于手机上装的这一版系统，App 运行期间不变，没有变化通知。
- 和手机的系统属性 `ro.build.user` 的值相同（电脑上用 `adb shell getprop ro.build.user` 能看到）。

## 示例

```js
console.log(Build.USER);
```

**结果**：控制台输出它的值。

## 对应的 Android API

`Build.USER`。

## 参见

- [`Build.HOST`](host.md)：编系统的机器
- [`Build`](../build.md)
