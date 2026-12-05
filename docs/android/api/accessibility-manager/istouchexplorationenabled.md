---
type: reference
native: "android.view.accessibility.AccessibilityManager#isTouchExplorationEnabled"
---

# `AccessibilityManager`：`isTouchExplorationEnabled` 属性

**`isTouchExplorationEnabled`** 只读属性表示**触摸浏览**开没开。触摸浏览开着时，手指摸到屏幕上的哪个东西，系统就念出它，点两下才是点击。读屏（TalkBack）开着时，它一定是 `true`，所以用它判断用户是不是在用读屏。

## 值

布尔值。

- 可读：是。每次读都向系统问一次现在的状态。
- 可写：否。
- 变了时派发 [`touchexplorationenabledchange`](touchexplorationenabledchange-event.md)。
- 在 Pixel 6（Android 17）上打开 TalkBack 后 10 秒内变成 `true`，关掉后变回 `false`。

## 示例

```js
const manager = application.accessibilityManager;
if (manager.isTouchExplorationEnabled) {
  console.log('读屏开着');
}
```

**效果**：开着读屏时控制台输出 `读屏开着`。

## 对应的 Android API

`AccessibilityManager.isTouchExplorationEnabled()`。

## 参见

- [`touchexplorationenabledchange`](touchexplorationenabledchange-event.md)：它变了
- [`isEnabled`](isenabled.md)：有没有任何一个无障碍服务开着
