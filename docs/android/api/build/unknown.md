---
type: reference
native: "android.os.Build#UNKNOWN"
---

# `Build.UNKNOWN` 静态属性

**`Build.UNKNOWN`** 静态属性是别的字段的值不知道时用的字符串 `'unknown'`。

## 值

字符串，总是 `'unknown'`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 它属于手机上装的这一版系统，App 运行期间不变，没有变化通知。
- 判断某个字段是不是不知道，和它比：`Build.BOOTLOADER === Build.UNKNOWN`。

## 示例

```js
console.log(Build.UNKNOWN);
```

**结果**：控制台输出它的值。

## 对应的 Android API

`Build.UNKNOWN`。

## 参见

- [`Build.BOOTLOADER`](bootloader.md)：引导程序的版本
- [`Build`](../build.md)
