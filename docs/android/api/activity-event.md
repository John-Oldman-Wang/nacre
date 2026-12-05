---
type: reference
native: android.app.Application.ActivityLifecycleCallbacks
status: partial
---

# `ActivityEvent`

**`ActivityEvent`** 是 `application` 上页面来去的两个事件的事件对象。它带着这个事件说的是哪个页面：[`activity`](activity-event/activity.md)。

页面（Activity）是系统为 App 创建的窗口，界面放在它上面，见 [`Activity`](activity.md)。

**继承关系**：[`Event`](../../api/event.md) → `ActivityEvent`

## 构造函数

[`ActivityEvent()`](activity-event/constructor.md)

自己建一个事件对象，用 `dispatchEvent()` 派发，在测试里模拟。`activity` 必须给。

## 实例属性

还继承 [`Event`](../../api/event.md) 的属性。

| 属性 | 说明 |
| --- | --- |
| [`activity`](activity-event/activity.md) <small>只读</small> | 建好的或者要销毁的页面 |

属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它，要直接读。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`Application`](application.md) | [`activitycreate`](application/activitycreate-event.md)、[`activitydestroy`](application/activitydestroy-event.md) |

运行时派发的这两个事件不能取消：`cancelable` 是 `false`，`preventDefault()` 不起作用。`target` 是 `application`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  console.log(e instanceof ActivityEvent, e.activity.lifecycleState);
});
```

**效果**：系统建好一个页面时，控制台输出 `true created`。

## 对应的 Android API

`Application.ActivityLifecycleCallbacks` 的 `onActivityPostCreated(activity, savedInstanceState)`、`onActivityDestroyed(activity)`。Java 里页面是回调的参数，这里是事件对象的属性；`savedInstanceState` 不在事件上。

## 参见

- [`activitycreate`](application/activitycreate-event.md)、[`activitydestroy`](application/activitydestroy-event.md)
- [`Activity`](activity.md)
- [处理页面和它的生命周期](../guides/activities.md)
