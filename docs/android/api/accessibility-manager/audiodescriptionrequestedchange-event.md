---
type: reference
native: "android.view.accessibility.AccessibilityManager#addAudioDescriptionRequestedChangeListener"
---

# `AccessibilityManager`：`audiodescriptionrequestedchange` 事件

**`audiodescriptionrequestedchange`** 事件在 [`isAudioDescriptionRequested`](isaudiodescriptionrequested.md) 变了时派发：用户在系统设置里打开或关掉了口述影像。

> **注意**：从 Android 13 起才有这个事件。Android 11、12 上加它的监听器不报错，它是一个自定义事件，运行时不会派发。

## 语法

```
application.accessibilityManager.addEventListener('audiodescriptionrequestedchange', (event) => { })
```

## 事件对象

普通的 [`Event`](../event.md)。`target` 是 `application.accessibilityManager`，不能取消，不带别的数据。新的值读 `isAudioDescriptionRequested`。

## 什么时候派发

- 用户打开或关掉口述影像。
- 在稍后派发，不在系统通知的那一刻。监听器里读 `isAudioDescriptionRequested` 已经是新的值。
- 在 Pixel 6（Android 17）上打开口述影像时派发一次，`isAudioDescriptionRequested` 变成 `true`；关掉时又派发一次，变回 `false`。
- `removeEventListener` 之后不再收到。

## 示例

```js
const manager = application.accessibilityManager;
manager.addEventListener('audiodescriptionrequestedchange', () => {
  if (!('isAudioDescriptionRequested' in manager)) return;
  console.log(manager.isAudioDescriptionRequested ? '口述影像打开了' : '口述影像关掉了');
});
```

**效果**：Android 13 起，用户打开口述影像时控制台输出 `口述影像打开了`，关掉时输出 `口述影像关掉了`。

## 对应的 Android API

`AccessibilityManager.addAudioDescriptionRequestedChangeListener(executor, listener)`。JS 里第一次加这个事件的监听器时才向系统注册。

## 参见

- [`isAudioDescriptionRequested`](isaudiodescriptionrequested.md)
- [`highcontrasttextenabledchange`](highcontrasttextenabledchange-event.md)：高对比度文字的开关
