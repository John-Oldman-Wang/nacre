---
type: reference
---

# `WindowInsetsAnimationProgressEvent()` 构造函数

**`WindowInsetsAnimationProgressEvent()`** 构造函数创建一个 [`WindowInsetsAnimationProgressEvent`](../window-insets-animation-progress-event.md)。

页面派发的这类事件由运行时创建。自己创建一个，用来在测试里用 `dispatchEvent()` 模拟动画的一帧。

## 语法

```
new WindowInsetsAnimationProgressEvent(type)
new WindowInsetsAnimationProgressEvent(type, { windowInsets, animations, cancelable })
```

### 参数

**`type`**

事件名，按 `String()` 转成字符串。页面派发的是 `'windowinsetsanimationprogress'`。

**`options.windowInsets`**

可选，对应 [`windowInsets`](windowinsets.md)。一个 [`WindowInsets`](../window-insets.md) 或者 `null`，原样放进事件对象，不转换。不给是 `null`。

`WindowInsets` 不能 `new`，可以用页面的 [`windowInsets`](../activity/windowinsets.md) 读到的那一份。

**`options.animations`**

可选，对应 [`animations`](animations.md)。一个数组，里面放 [`WindowInsetsAnimation`](../window-insets-animation.md)。运行时复制一份、冻结之后放进事件对象，之后改原来的数组不影响事件。不给是冻结的空数组。

**`options.cancelable`**

可选，布尔值，按真假值转换。不给是 `false`。

整个 options 是 `null` 或 `undefined` 时等于空对象。

### 返回值

新建的 `WindowInsetsAnimationProgressEvent`。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'WindowInsetsAnimationProgressEvent': 1 argument required, but only 0 present.`
- `options.windowInsets` 既不是 `WindowInsets` 也不是 `null`：比如传 `{}`，抛 `WindowInsetsAnimationProgressEvent: init.windowInsets must be null or a WindowInsets, got an Object`。
- `options.animations` 不是数组：比如传 `null`，抛 `WindowInsetsAnimationProgressEvent: init.animations must be an array, got null`。
- `options.animations` 里的元素不是 `WindowInsetsAnimation`：比如传 `[{}]`，抛 `WindowInsetsAnimationProgressEvent: init.animations: elements must be WindowInsetsAnimation, got an Object`。
- 不带 `new`，当成函数调用。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    const event = new WindowInsetsAnimationProgressEvent('windowinsetsanimationprogress', { windowInsets: insets });
    console.log(event.windowInsets === insets, event.animations.length);
  });
});
```

**结果**：页面的窗口挂上屏幕之后，控制台输出 `true 0`：给的 `windowInsets` 原样拿到，没给 `animations` 是空数组。

## 对应的 Android API

没有对应的系统 API。系统调 `WindowInsetsAnimation.Callback.onProgress` 时，运行时创建这个事件对象。

## 参见

- [`WindowInsetsAnimationProgressEvent`](../window-insets-animation-progress-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md)：把自己建的事件派发出去
