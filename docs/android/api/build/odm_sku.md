---
type: reference
native: "android.os.Build#ODM_SKU"
---

# `Build.ODM_SKU` 静态属性

**`Build.ODM_SKU`** 静态属性是原始设计制造商（ODM）给这台设备的 SKU。ODM 是替品牌设计、生产设备的厂商；SKU 是区分同一型号不同配置的编码。

## 值

字符串。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 它属于手机上装的这一版系统，App 运行期间不变，没有变化通知。
- Android 12 起才有。更老的系统上 `Build` 没有这个属性：`'ODM_SKU' in Build` 是 `false`，读到 `undefined`。

## 示例

```js
console.log(Build.ODM_SKU ?? '这台手机的系统太老，没有这个字段');
```

**结果**：Android 12 起，控制台输出它的值；更老的系统上输出 `这台手机的系统太老，没有这个字段`。

## 对应的 Android API

`Build.ODM_SKU`。

## 参见

- [`Build.SKU`](sku.md)：硬件的 SKU
- [`Build`](../build.md)
