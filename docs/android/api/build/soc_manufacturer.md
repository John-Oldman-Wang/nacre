---
type: reference
native: "android.os.Build#SOC_MANUFACTURER"
---

# `Build.SOC_MANUFACTURER` 静态属性

**`Build.SOC_MANUFACTURER`** 静态属性是主芯片（SoC）的制造商。SoC 是把处理器、图形处理器等做在一起的那块主芯片。

## 值

字符串。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 它属于手机上装的这一版系统，App 运行期间不变，没有变化通知。
- Android 12 起才有。更老的系统上 `Build` 没有这个属性：`'SOC_MANUFACTURER' in Build` 是 `false`，读到 `undefined`。
- 和手机的系统属性 `ro.soc.manufacturer` 的值相同（电脑上用 `adb shell getprop ro.soc.manufacturer` 能看到）。

## 示例

```js
console.log(Build.SOC_MANUFACTURER ?? '这台手机的系统太老，没有这个字段');
```

**结果**：Android 12 起，控制台输出它的值；更老的系统上输出 `这台手机的系统太老，没有这个字段`。

## 对应的 Android API

`Build.SOC_MANUFACTURER`。

## 参见

- [`Build.SOC_MODEL`](soc_model.md)：主芯片的型号
- [`Build`](../build.md)
