---
type: reference
native: "android.view.accessibility.AccessibilityEvent#TYPE_VIEW_ACCESSIBILITY_FOCUSED"
---

# `View`：`accessibilityfocus` 事件

**`accessibilityfocus`** 事件在读屏（TalkBack）的焦点移到视图上之后派发：读屏开始念这个视图了。

## 语法

```
view.addEventListener('accessibilityfocus', (event) => { })
```

## 事件对象

[`Event`](../event.md)。`type` 是 `'accessibilityfocus'`，`target` 是读屏停上来的视图。不能取消，不带别的字段。

## 什么时候派发

- 用读屏的用户滑到这个视图、点了它，读屏的焦点移过来之后。
- 代码调 [`performAccessibilityAction('accessibilityFocus')`](performaccessibilityaction.md) 并且返回 `true` 之后。
- 不在焦点移过来的当场派发：当前正在执行的代码结束之后，才执行监听器。监听器执行时 [`isAccessibilityFocused`](isaccessibilityfocused.md) 已经是 `true`。
- 只派发给读屏停上来的那个视图，不派发给它的父视图。读屏没开时不会派发。
- 视图自由时就能加监听器，放进页面后开始收到。
- 代码移动焦点触发的，在 Pixel 6（Android 17）开着读屏时验过；用户滑过去触发的，**未在真机验证**。

## 示例

```js
const video = new View();
video.contentDescription = '介绍视频';
video.addEventListener('accessibilityfocus', () => {
  console.log('读屏停在视频上');
});
video.addEventListener('accessibilityblur', () => {
  console.log('读屏离开了视频');
});
```

**效果**：放进页面后，读屏的用户滑到这个视图时控制台输出「读屏停在视频上」，滑走时输出「读屏离开了视频」。

## 对应的 Android API

读屏的焦点移过来时，系统在视图上发一个 `AccessibilityEvent.TYPE_VIEW_ACCESSIBILITY_FOCUSED`。Java 要装一个 `View.AccessibilityDelegate`、覆写 `sendAccessibilityEvent()` 才看得到它。

## 参见

- [`accessibilityblur`](accessibilityblur-event.md)：读屏的焦点走了
- [`isAccessibilityFocused`](isaccessibilityfocused.md)：读屏的焦点现在在不在这里
