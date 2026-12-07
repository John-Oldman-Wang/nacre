---
type: reference
native: "android.os.Build#BOARD"
---

# `Build.BOARD` 静态属性

**`Build.BOARD`** 静态属性是手机主板的名字。

## 值

字符串。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 它属于手机上装的这一版系统，App 运行期间不变，没有变化通知。
- 和手机的系统属性 `ro.product.board` 的值相同（电脑上用 `adb shell getprop ro.product.board` 能看到）。

## 示例

```js
console.log(Build.BOARD);
```

**结果**：控制台输出它的值。

## 对应的 Android API

`Build.BOARD`。

## 参见

- [`Build.HARDWARE`](hardware.md)：硬件的名字
- [`Build`](../build.md)
