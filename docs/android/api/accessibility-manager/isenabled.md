---
type: reference
native: "android.view.accessibility.AccessibilityManager#isEnabled"
---

# `AccessibilityManager`：`isEnabled` 属性

**`isEnabled`** 只读属性表示手机上有没有任何一个无障碍服务开着：读屏（TalkBack）、用开关操作手机的服务，也包括密码管理器这类借用无障碍功能的程序。

## 值

布尔值。

- 可读：是。每次读都向系统问一次现在的状态。
- 可写：否。
- `true`：至少开着一个无障碍服务。`false`：一个都没开。
- 变了时派发 [`enabledchange`](enabledchange-event.md)。
- 要知道用户是不是在用读屏，看 [`isTouchExplorationEnabled`](istouchexplorationenabled.md)：`isEnabled` 是 `true` 时不一定开着读屏。
- 在 Pixel 6（Android 17）上打开 TalkBack 后读到 `true`。

## 示例

```js
const manager = application.accessibilityManager;
console.log(typeof manager.isEnabled);
```

**结果**：控制台输出 `boolean`。

## 对应的 Android API

`AccessibilityManager.isEnabled()`。

## 参见

- [`enabledchange`](enabledchange-event.md)：它变了
- [`isTouchExplorationEnabled`](istouchexplorationenabled.md)：读屏开没开
