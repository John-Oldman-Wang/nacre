---
type: reference
native: "android.os.Build#TYPE"
---

# `Build.TYPE` 静态属性

**`Build.TYPE`** 静态属性是这一版系统构建的类型：`'user'` 是发给用户的正式版，`'userdebug'` 是带调试功能的版本，`'eng'` 是开发用的版本。

## 值

字符串。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 它属于手机上装的这一版系统，App 运行期间不变，没有变化通知。
- 和手机的系统属性 `ro.build.type` 的值相同（电脑上用 `adb shell getprop ro.build.type` 能看到）。

## 示例

```js
console.log(Build.TYPE);
```

**结果**：控制台输出它的值。

## 对应的 Android API

`Build.TYPE`。

## 参见

- [`Build.TAGS`](tags.md)：构建的标签
- [`Build`](../build.md)
