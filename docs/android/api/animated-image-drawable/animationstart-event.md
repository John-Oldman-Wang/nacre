---
type: reference
native: "android.graphics.drawable.Animatable2.AnimationCallback#onAnimationStart"
---

# `AnimatedImageDrawable`：`animationstart` 事件

**`animationstart`** 事件在动图开始播放时派发。

## 语法

```
addEventListener('animationstart', (event) => { })
```

## 事件对象

普通的 `Event`，除了 `type` 和 `target` 不带别的字段。`target` 是这个动图。

不能取消：`cancelable` 是 `false`，`preventDefault()` 没有效果。

## 什么时候派发

- 调 [`start()`](start.md) 之后、动图开始播放时派发。
- 派发在开始播放之后：监听器在当前这段代码执行完之后才被调用，不在 `start()` 里面。
- 同一个动图用在好几个视图上时，只派发一次，不是每个视图一次。
- 动图不是视图，不分自由和挂上，什么时候都能加监听器。

## 示例

```js
const d = await AImageDecoder.decodeDrawable('images/spin.gif');
if (d instanceof AnimatedImageDrawable) {
  d.addEventListener('animationstart', () => {
    console.log('开始播了');
  });
  const view = new ImageView();
  view.drawable = d;
  d.start();
}
```

**效果**：`view` 放进页面后，控制台输出 `开始播了`。

## 对应的 Android API

`Animatable2.AnimationCallback.onAnimationStart(Drawable)`。Java 用 `registerAnimationCallback()` 登记回调，这里用 `addEventListener()`。

## 参见

- [`animationend`](animationend-event.md)：播完或停下
- [`start()`](start.md)
