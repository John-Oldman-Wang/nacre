---
type: reference
native: "android.os.Build#TAGS"
---

# `Build.TAGS` 静态属性

**`Build.TAGS`** 静态属性是描述这一版系统构建的标签，用逗号隔开。

## 值

字符串，比如 `'release-keys'`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 它属于手机上装的这一版系统，App 运行期间不变，没有变化通知。
- 和手机的系统属性 `ro.build.tags` 的值相同（电脑上用 `adb shell getprop ro.build.tags` 能看到）。

## 示例

```js
console.log(Build.TAGS);
```

**结果**：控制台输出它的值。

## 对应的 Android API

`Build.TAGS`。

## 参见

- [`Build.TYPE`](type.md)：构建的类型
- [`Build`](../build.md)
