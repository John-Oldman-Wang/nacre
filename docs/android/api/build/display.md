---
type: reference
native: "android.os.Build#DISPLAY"
---

# `Build.DISPLAY` 静态属性

**`Build.DISPLAY`** 静态属性是给用户看的系统构建编号。

## 值

字符串。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 它属于手机上装的这一版系统，App 运行期间不变，没有变化通知。
- 和手机的系统属性 `ro.build.display.id` 的值相同（电脑上用 `adb shell getprop ro.build.display.id` 能看到）。

## 示例

```js
console.log(Build.DISPLAY);
```

**结果**：控制台输出它的值。

## 对应的 Android API

`Build.DISPLAY`。

## 参见

- [`Build.ID`](id.md)：构建的编号
- [`Build`](../build.md)
