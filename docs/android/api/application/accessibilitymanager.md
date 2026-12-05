---
type: reference
native: "android.content.Context#getSystemService"
---

# `Application`：`accessibilityManager` 属性

**`accessibilityManager`** 只读属性是 App 的 [`AccessibilityManager`](../accessibility-manager.md)：读屏和别的无障碍服务开没开、变化的事件、界面该留多久。

## 值

一个 `AccessibilityManager`。

- 可读：是。每次读到的是同一个对象，`application.accessibilityManager === application.accessibilityManager` 是 `true`。
- 可写：否。
- 在 `main.js` 的最外层就能读，不用等页面。

## 示例

```js
const manager = application.accessibilityManager;
console.log(manager instanceof AccessibilityManager, manager.isTouchExplorationEnabled);
```

**结果**：读屏没开时，控制台输出 `true false`。

## 对应的 Android API

`Context.getSystemService(AccessibilityManager.class)`。

## 参见

- [`AccessibilityManager`](../accessibility-manager.md)
