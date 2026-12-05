---
type: reference
native: "android.graphics.drawable.AnimatedImageDrawable#start"
---

# `AnimatedImageDrawable`：`start()` 方法

**`start()`** 方法让动图开始播放。

## 语法

```
start()
```

### 参数

无。

### 返回值

无（`undefined`）。

### 异常

无。动图没写进任何视图时调用也不抛。

## 说明

- 开始播放时派发 [`animationstart`](animationstart-event.md)，[`isRunning`](isrunning.md) 变成 `true`。
- 按 [`repeatCount`](repeatcount.md) 播完之后自己停下，派发 [`animationend`](animationend-event.md)。
- 动图要画在屏幕上才看得到在动：写进一个在页面上的视图之后再调，或者先调、之后再写进去都可以。
- 同一个动图用在好几个视图上时，调一次 `start()`，所有视图一起播放。
- 解码出来时动图没有在播，`isRunning` 是 `false`，要调 `start()`。

## 示例

```js
const d = await AImageDecoder.decodeDrawable('images/spin.gif');
if (d instanceof AnimatedImageDrawable) {
  d.repeatCount = 0;
  d.addEventListener('animationstart', () => console.log('开始'));
  d.addEventListener('animationend', () => console.log('结束'));
  const view = new ImageView();
  view.drawable = d;
  d.start();
}
```

**效果**：`view` 放进页面后，动图播一遍，控制台先输出 `开始`，播完输出 `结束`。

## 对应的 Android API

`AnimatedImageDrawable.start()`。

## 参见

- [`stop()`](stop.md)：停止播放
- [`repeatCount`](repeatcount.md)：播几遍
- [`animationstart`](animationstart-event.md)
