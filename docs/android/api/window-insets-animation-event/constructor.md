---
type: reference
---

# `WindowInsetsAnimationEvent()` 构造函数

**`WindowInsetsAnimationEvent()`** 构造函数创建一个 [`WindowInsetsAnimationEvent`](../window-insets-animation-event.md)。

页面派发的这类事件由运行时创建。自己创建一个，用来在测试里用 `dispatchEvent()` 模拟动画的开始、结束。

## 语法

```
new WindowInsetsAnimationEvent(type)
new WindowInsetsAnimationEvent(type, { animation, cancelable })
```

### 参数

**`type`**

事件名，按 `String()` 转成字符串。页面派发的是 `'windowinsetsanimationprepare'`、`'windowinsetsanimationstart'`、`'windowinsetsanimationend'`。

**`options.animation`**

可选，对应 [`animation`](animation.md)。一个 [`WindowInsetsAnimation`](../window-insets-animation.md) 或者 `null`，原样放进事件对象，不转换。不给是 `null`。

`WindowInsetsAnimation` 不能 `new`，要从页面派发的这几个事件里拿一个。

**`options.cancelable`**

可选，布尔值，按真假值转换。不给是 `false`。

整个 options 是 `null` 或 `undefined` 时等于空对象。

### 返回值

新建的 `WindowInsetsAnimationEvent`。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'WindowInsetsAnimationEvent': 1 argument required, but only 0 present.`
- `options.animation` 既不是 `WindowInsetsAnimation` 也不是 `null`：比如传 `{}`，抛 `WindowInsetsAnimationEvent: init.animation must be null or a WindowInsetsAnimation, got an Object`。
- 不带 `new`，当成函数调用。

## 示例

```js
const event = new WindowInsetsAnimationEvent('windowinsetsanimationend');
console.log(event.animation, event.cancelable);
```

**结果**：控制台输出 `null false`。

## 对应的 Android API

没有对应的系统 API。系统调 `WindowInsetsAnimation.Callback` 的 `onPrepare`、`onStart`、`onEnd` 时，运行时创建这个事件对象。

## 参见

- [`WindowInsetsAnimationEvent`](../window-insets-animation-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md)：把自己建的事件派发出去
