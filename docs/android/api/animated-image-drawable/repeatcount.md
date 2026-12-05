---
type: reference
native: "android.graphics.drawable.AnimatedImageDrawable#setRepeatCount"
---

# `AnimatedImageDrawable`：`repeatCount` 属性

**`repeatCount`** 属性是动图播完第一遍之后再重复几遍，或者 `'infinite'`：一直循环。

## 值

0 或更大的整数，或者字符串 `'infinite'`。

- 可读：是。
- 可写：是。
- 默认值：动图文件里写的次数。文件里写着无限循环的 GIF，读到 `'infinite'`。
- `0`：只播一遍。`2`：一共播三遍。
- `'infinite'`：一直循环，直到调 [`stop()`](stop.md)。
- 播完最后一遍时动图停下，派发 [`animationend`](animationend-event.md)，[`isRunning`](isrunning.md) 变成 `false`。
- 只在 JS 写它时变，所以没有变化通知。

### 写错时

- 负数：抛 `RangeError`，比如 `repeatCount: expected an integer not less than 0, got -5`。
- 不是有限的数（`NaN`、普通对象）：抛 `TypeError`，比如 `repeatCount: expected a finite number, got Object`。
- 字符串只认 `'infinite'`：别的字符串（包括 `'3'` 这样写成字符串的数）不抛异常，控制台输出一条警告，值保持不变，比如 `[Nacre] repeatCount has no value "forever"; expected one of: infinite, ignored`。
- 抛了之后值不变。小数去掉小数部分；`null` 按 `Number(null)` 得到 0。

## 示例

```js
const d = await AImageDecoder.decodeDrawable('images/spin.gif');
if (d instanceof AnimatedImageDrawable) {
  console.log(d.repeatCount);
  d.repeatCount = 2;
  console.log(d.repeatCount);
}
```

**结果**：`assets/images/spin.gif` 是无限循环的 GIF 时，控制台先输出 `infinite`，再输出 `2`。

## 对应的 Android API

`AnimatedImageDrawable.setRepeatCount(int)` 和 `getRepeatCount()`。Java 的 `AnimatedImageDrawable.REPEAT_INFINITE`（-1）写成 `'infinite'`；写 -1 抛 `RangeError`。

## 参见

- [`start()`](start.md)：开始播放
- [`animationend`](animationend-event.md)：播完时派发
