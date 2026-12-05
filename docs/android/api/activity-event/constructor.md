---
type: reference
---

# `ActivityEvent()` 构造函数

**`ActivityEvent()`** 构造函数创建一个 [`ActivityEvent`](../activity-event.md)。

`application` 派发的这类事件由运行时创建。自己创建一个，用来在测试里用 `dispatchEvent()` 模拟页面的来去。

## 语法

```
new ActivityEvent(type, { activity })
new ActivityEvent(type, { activity, cancelable })
```

### 参数

**`type`**

事件名，按 `String()` 转成字符串。`application` 派发的是 `'activitycreate'`、`'activitydestroy'`。

**`options.activity`**

必填，对应 [`activity`](activity.md)。一个 [`Activity`](../activity.md)，原样放进事件对象，不转换。

`Activity` 不能 `new`，要从 [`activitycreate`](../application/activitycreate-event.md) 或者 [`application.activities`](../application/activities.md) 里拿一个。

**`options.cancelable`**

可选，布尔值，按真假值转换。不给是 `false`。

### 返回值

新建的 `ActivityEvent`。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'ActivityEvent': 1 argument required, but only 0 present.`
- 没给 `activity`，或者整个 options 是 `null`、`undefined`：`Failed to construct 'ActivityEvent': init.activity must be an Activity, got undefined`。
- `activity` 不是页面：比如传 `{}`，抛 `Failed to construct 'ActivityEvent': init.activity must be an Activity, got Object`。
- 不带 `new`，当成函数调用。

## 说明

自己派发的事件只调用监听器。派发一个自己建的 `activitycreate` 不会建出页面，`application.activities` 也不变。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const copy = new ActivityEvent('mytest', { activity: e.activity });
  console.log(copy.activity === e.activity, copy.cancelable);
});
```

**结果**：系统建好一个页面时，控制台输出 `true false`。

## 对应的 Android API

没有对应的系统 API。系统调 `Application.ActivityLifecycleCallbacks` 的 `onActivityPostCreated`、`onActivityDestroyed` 时，运行时创建这个事件对象。

## 参见

- [`ActivityEvent`](../activity-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md)：把自己建的事件派发出去
