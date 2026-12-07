---
type: reference
native: "android.view.accessibility.AccessibilityManager#getAccessibilityFocusStrokeWidth"
---

# `AccessibilityManager`：`accessibilityFocusStrokeWidth` 属性

**`accessibilityFocusStrokeWidth`** 只读属性是读屏焦点框的线有多粗。读屏（TalkBack）念到屏幕上的一个东西时，在它四周画一个框，这个框就是读屏焦点框。App 自己画一个表示「读屏正在念这里」的框时，用这个粗细，和系统画的一样。

> **注意**：从 Android 12 起才有这个属性。Android 11 上没有它，用之前先判断 `'accessibilityFocusStrokeWidth' in manager`。

## 值

一个数，单位是 [dp](../units.md)，可以有小数。

- 可读：是。每次读都向系统问一次现在的值。
- 可写：否。给它赋值抛 `TypeError`。
- 在 Pixel 6（Android 17）上读到约 4.19 dp（系统给的是 11 像素，屏幕密度是 2.625）。
- 系统不通知它的变化，所以没有变化事件。要用的时候再读一次。
- 框的颜色是 [`accessibilityFocusColor`](accessibilityfocuscolor.md)。

## 示例

```js
const manager = application.accessibilityManager;
const width = manager.accessibilityFocusStrokeWidth;
if (width !== undefined) {
  console.log('读屏焦点框粗 ' + width.toFixed(1) + ' dp');
}
```

**结果**：Android 12 起，控制台输出框的粗细，比如 Pixel 6 上是 `读屏焦点框粗 4.2 dp`；Android 11 上什么都不输出。

## 对应的 Android API

`AccessibilityManager.getAccessibilityFocusStrokeWidth()`，改成了只读属性。Java 给的是像素，这里按屏幕密度换算成 dp。

## 参见

- [`accessibilityFocusColor`](accessibilityfocuscolor.md)：框的颜色
- [单位](../units.md)：dp 和像素
