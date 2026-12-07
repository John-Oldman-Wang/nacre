---
type: reference
native: "android.os.Build#FINGERPRINT"
---

# `Build.FINGERPRINT` 静态属性

**`Build.FINGERPRINT`** 静态属性是唯一标识这一版系统构建的字符串。

## 值

字符串。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 它属于手机上装的这一版系统，App 运行期间不变，没有变化通知。
- 它由别的字段按固定的格式拼成：`${Build.BRAND}/${Build.PRODUCT}/${Build.DEVICE}:${Build.VERSION.RELEASE_OR_CODENAME}/${Build.ID}/${Build.VERSION.INCREMENTAL}:${Build.TYPE}/${Build.TAGS}`。
- 要用其中的某一段，直接读那个字段，不要拆这个字符串。
- 和手机的系统属性 `ro.build.fingerprint` 的值相同（电脑上用 `adb shell getprop ro.build.fingerprint` 能看到）。

## 示例

```js
console.log(Build.FINGERPRINT);
```

**结果**：控制台输出它的值。

## 对应的 Android API

`Build.FINGERPRINT`。

## 参见

- [`Build.fingerprintedPartitions`](fingerprintedpartitions.md)：各个分区自己的指纹
- [`Build`](../build.md)
