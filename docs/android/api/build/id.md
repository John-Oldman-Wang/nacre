---
type: reference
native: "android.os.Build#ID"
---

# `Build.ID` 静态属性

**`Build.ID`** 静态属性是这一版系统构建的编号或标签。

## 值

字符串。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 它属于手机上装的这一版系统，App 运行期间不变，没有变化通知。
- 和手机的系统属性 `ro.build.id` 的值相同（电脑上用 `adb shell getprop ro.build.id` 能看到）。

## 示例

```js
console.log(Build.ID);
```

**结果**：控制台输出它的值。

## 对应的 Android API

`Build.ID`。

## 参见

- [`Build.DISPLAY`](display.md)：给用户看的构建编号
- [`Build.FINGERPRINT`](fingerprint.md)：构建的指纹
- [`Build`](../build.md)
