---
type: reference
native: "android.os.Build#getRadioVersion"
---

# `Build.radioVersion` 静态属性

**`Build.radioVersion`** 静态属性是基带固件的版本。基带是手机上负责打电话、连移动网络的那部分硬件，固件是跑在它上面的程序。

## 值

字符串，或者 `null`。

- 可读：是。每次读都向系统问一次。
- 可写：否。给它赋值抛 `TypeError`。
- `null`：现在还不知道（基带还没启动），或者这台设备没有基带。基带启动之后再读可能就有值了，没有变化通知。

## 示例

```js
console.log(Build.radioVersion ?? '不知道基带版本');
```

**结果**：控制台输出基带固件的版本；不知道时输出 `不知道基带版本`。

## 对应的 Android API

`Build.getRadioVersion()`，Java 是一个静态方法；这里是属性，每次读都调一次。Java 得到空字符串时这里也是 `null`。

## 参见

- [`Build.BOOTLOADER`](bootloader.md)：引导程序的版本
- [`Build`](../build.md)
