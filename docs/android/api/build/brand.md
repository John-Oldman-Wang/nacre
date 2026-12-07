---
type: reference
native: "android.os.Build#BRAND"
---

# `Build.BRAND` 静态属性

**`Build.BRAND`** 静态属性是产品对用户显示的品牌。

## 值

字符串，比如 `'google'`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 它属于手机上装的这一版系统，App 运行期间不变，没有变化通知。
- 和手机的系统属性 `ro.product.brand` 的值相同（电脑上用 `adb shell getprop ro.product.brand` 能看到）。

## 示例

```js
console.log(Build.BRAND);
```

**结果**：控制台输出它的值。

## 对应的 Android API

`Build.BRAND`。

## 参见

- [`Build.MANUFACTURER`](manufacturer.md)：制造商
- [`Build.MODEL`](model.md)：型号
- [`Build`](../build.md)
