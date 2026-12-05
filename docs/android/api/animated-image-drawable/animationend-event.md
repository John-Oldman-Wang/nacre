---
type: reference
native: "android.graphics.drawable.Animatable2.AnimationCallback#onAnimationEnd"
---

# `AnimatedImageDrawable`：`animationend` 事件

**`animationend`** 事件在动图停止播放时派发：按 [`repeatCount`](repeatcount.md) 播完了，或者被 [`stop()`](stop.md) 停下。

## 语法

```
addEventListener('animationend', (event) => { })
```

## 事件对象

普通的 `Event`，除了 `type` 和 `target` 不带别的字段。`target` 是这个动图。事件对象上没有区分「播完」和「被停下」的字段。

不能取消：`cancelable` 是 `false`，`preventDefault()` 没有效果。

## 什么时候派发

- `repeatCount` 是一个数时，播完最后一遍派发。
- 正在播放时调 `stop()`，派发。`repeatCount` 是 `'infinite'` 时只有这一种情况。
- 派发在停下之后：监听器在当前这段代码执行完之后才被调用。
- 同一个动图用在好几个视图上时，只派发一次，不是每个视图一次。
- 动图不是视图，不分自由和挂上，什么时候都能加监听器。

## 示例

```js
const d = await AImageDecoder.decodeDrawable('images/spin.gif');
if (d instanceof AnimatedImageDrawable) {
  d.repeatCount = 0;
  d.addEventListener('animationend', () => {
    console.log('播完了');
  }, { once: true });
  const view = new ImageView();
  view.drawable = d;
  d.start();
}
```

**效果**：`view` 放进页面后，动图播一遍，控制台输出 `播完了`。

## 对应的 Android API

`Animatable2.AnimationCallback.onAnimationEnd(Drawable)`。Java 用 `registerAnimationCallback()` 登记回调，这里用 `addEventListener()`。

## 参见

- [`animationstart`](animationstart-event.md)：开始播放
- [`stop()`](stop.md)
