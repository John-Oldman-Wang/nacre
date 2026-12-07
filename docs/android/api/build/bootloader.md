---
type: reference
native: "android.os.Build#BOOTLOADER"
---

# `Build.BOOTLOADER` 静态属性

**`Build.BOOTLOADER`** 静态属性是引导程序的版本号。引导程序是手机开机时最先运行的程序，由它启动系统。

## 值

字符串。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 它属于手机上装的这一版系统，App 运行期间不变，没有变化通知。
- 和手机的系统属性 `ro.bootloader` 的值相同（电脑上用 `adb shell getprop ro.bootloader` 能看到）。

## 示例

```js
console.log(Build.BOOTLOADER);
```

**结果**：控制台输出它的值。

## 对应的 Android API

`Build.BOOTLOADER`。

## 参见

- [`Build.radioVersion`](radioversion.md)：基带固件的版本
- [`Build`](../build.md)
