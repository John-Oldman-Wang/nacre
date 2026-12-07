---
type: reference
native: "android.os.Build#MANUFACTURER"
---

# `Build.MANUFACTURER` 静态属性

**`Build.MANUFACTURER`** 静态属性是产品和硬件的制造商。

## 值

字符串，比如 `'Google'`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 它属于手机上装的这一版系统，App 运行期间不变，没有变化通知。
- 和手机的系统属性 `ro.product.manufacturer` 的值相同（电脑上用 `adb shell getprop ro.product.manufacturer` 能看到）。

## 示例

```js
console.log(Build.MANUFACTURER);
```

**结果**：控制台输出它的值。

## 对应的 Android API

`Build.MANUFACTURER`。

## 参见

- [`Build.BRAND`](brand.md)：品牌
- [`Build.MODEL`](model.md)：型号
- [`Build`](../build.md)
