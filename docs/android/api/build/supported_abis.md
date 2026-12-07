---
type: reference
native: "android.os.Build#SUPPORTED_ABIS"
---

# `Build.SUPPORTED_ABIS` 静态属性

**`Build.SUPPORTED_ABIS`** 静态属性是这台手机支持的全部 ABI，最优先的排第一。ABI 是原生代码编给哪种处理器、按什么约定调用的规格，比如 `'arm64-v8a'`。

## 值

一个冻结的字符串数组，比如 `['arm64-v8a']`。

- 可读：是。每次读到同一个数组。
- 可写：否。给它赋值抛 `TypeError`。数组是冻结的，不能往里加、删、改。
- 它属于手机上装的这一版系统，App 运行期间不变，没有变化通知。
- 用逗号连起来，和手机的系统属性 `ro.product.cpu.abilist` 的值相同（电脑上用 `adb shell getprop ro.product.cpu.abilist` 能看到）。

## 示例

```js
console.log(Build.SUPPORTED_ABIS.join(', '));
```

**结果**：控制台输出数组里的 ABI，用逗号隔开。

## 对应的 Android API

`Build.SUPPORTED_ABIS`。Java 得到 `String[]`，这里是冻结的数组。

## 参见

- [`Build.SUPPORTED_64_BIT_ABIS`](supported_64_bit_abis.md)：其中 64 位的
- [`Build.SUPPORTED_32_BIT_ABIS`](supported_32_bit_abis.md)：其中 32 位的
- [`Build`](../build.md)
