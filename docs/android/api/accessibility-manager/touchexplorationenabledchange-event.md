---
type: reference
native: "android.view.accessibility.AccessibilityManager#addTouchExplorationStateChangeListener"
---

# `AccessibilityManager`：`touchexplorationenabledchange` 事件

**`touchexplorationenabledchange`** 事件在 [`isTouchExplorationEnabled`](istouchexplorationenabled.md) 变了时派发。用户打开或关掉读屏（TalkBack）时就派发它。

## 语法

```
application.accessibilityManager.addEventListener('touchexplorationenabledchange', (event) => { })
```

## 事件对象

[`Event`](../../../api/event.md)。`target` 是 `application.accessibilityManager`，不能取消，不带别的数据。新的值读 `isTouchExplorationEnabled`。

## 什么时候派发

- 触摸浏览打开或关掉。
- 在稍后派发，不在系统通知的那一刻。监听器里读 `isTouchExplorationEnabled` 已经是新的值。
- 在 Pixel 6（Android 17）上打开 TalkBack 时派发，`isTouchExplorationEnabled` 变成 `true`；关掉时又派发一次，变回 `false`。
- `removeEventListener` 之后不再收到。

## 示例

```js
const manager = application.accessibilityManager;
manager.addEventListener('touchexplorationenabledchange', () => {
  console.log(manager.isTouchExplorationEnabled ? '读屏打开了' : '读屏关掉了');
});
```

**效果**：用户打开读屏时控制台输出 `读屏打开了`，关掉时输出 `读屏关掉了`。

## 对应的 Android API

`AccessibilityManager.addTouchExplorationStateChangeListener()`。JS 里第一次加这个事件的监听器时才向系统注册。

## 参见

- [`isTouchExplorationEnabled`](istouchexplorationenabled.md)
- [`enabledchange`](enabledchange-event.md)：任何无障碍服务的开关
