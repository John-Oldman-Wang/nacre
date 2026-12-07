---
type: reference
native: "android.os.Build#DEVICE"
---

# `Build.DEVICE` 静态属性

**`Build.DEVICE`** 静态属性是设备的工业设计名：厂商内部给这款硬件起的代号。

## 值

字符串，比如 `'oriole'`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 它属于手机上装的这一版系统，App 运行期间不变，没有变化通知。
- 和手机的系统属性 `ro.product.device` 的值相同（电脑上用 `adb shell getprop ro.product.device` 能看到）。

## 示例

```js
console.log(Build.DEVICE);
```

**结果**：控制台输出它的值。

## 对应的 Android API

`Build.DEVICE`。

## 参见

- [`Build.MODEL`](model.md)：给用户看的型号
- [`Build.PRODUCT`](product.md)：产品名
- [`Build`](../build.md)
