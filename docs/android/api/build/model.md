---
type: reference
native: "android.os.Build#MODEL"
---

# `Build.MODEL` 静态属性

**`Build.MODEL`** 静态属性是产品对用户显示的型号名。

## 值

字符串，比如 `'Pixel 6'`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 它属于手机上装的这一版系统，App 运行期间不变，没有变化通知。
- 和手机的系统属性 `ro.product.model` 的值相同（电脑上用 `adb shell getprop ro.product.model` 能看到）。

## 示例

```js
console.log(Build.MODEL);
```

**结果**：控制台输出它的值。

## 对应的 Android API

`Build.MODEL`。

## 参见

- [`Build.MANUFACTURER`](manufacturer.md)：制造商
- [`Build.DEVICE`](device.md)：设计代号
- [`Build`](../build.md)
