---
type: reference
native: "android.os.Build#PRODUCT"
---

# `Build.PRODUCT` 静态属性

**`Build.PRODUCT`** 静态属性是整个产品的名字。

## 值

字符串。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 它属于手机上装的这一版系统，App 运行期间不变，没有变化通知。
- 和手机的系统属性 `ro.product.name` 的值相同（电脑上用 `adb shell getprop ro.product.name` 能看到）。

## 示例

```js
console.log(Build.PRODUCT);
```

**结果**：控制台输出它的值。

## 对应的 Android API

`Build.PRODUCT`。

## 参见

- [`Build.DEVICE`](device.md)：设计代号
- [`Build`](../build.md)
