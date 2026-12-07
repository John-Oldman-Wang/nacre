---
type: reference
native: "android.os.Build#STRONGBOX_MANUFACTURER"
---

# `Build.STRONGBOX_MANUFACTURER` 静态属性

**`Build.STRONGBOX_MANUFACTURER`** 静态属性是StrongBox 的制造商。StrongBox 是手机上单独的一块安全硬件，用来存放和使用密钥。

## 值

字符串。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 它属于手机上装的这一版系统，App 运行期间不变，没有变化通知。
- Android 17 起才有。更老的系统上 `Build` 没有这个属性：`'STRONGBOX_MANUFACTURER' in Build` 是 `false`，读到 `undefined`。

## 示例

```js
console.log(Build.STRONGBOX_MANUFACTURER ?? '这台手机的系统太老，没有这个字段');
```

**结果**：Android 17 起，控制台输出它的值；更老的系统上输出 `这台手机的系统太老，没有这个字段`。

## 对应的 Android API

`Build.STRONGBOX_MANUFACTURER`。

## 参见

- [`Build.STRONGBOX_MODEL`](strongbox_model.md)：StrongBox 的型号
- [`Build`](../build.md)
