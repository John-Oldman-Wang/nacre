---
type: reference
native: "android.app.Application.ActivityLifecycleCallbacks#onActivityPostCreated"
---

# `ActivityEvent`：`activity` 属性

**`activity`** 只读属性是这个事件说的那个页面：`activitycreate` 里是刚建好的页面，`activitydestroy` 里是要销毁的页面。

## 值

一个 [`Activity`](../activity.md)。

- 只读。给它赋值抛 `TypeError`。
- 同一个页面在它所有的事件里是同一个对象：`activitycreate` 的 `e.activity`、[`application.activities`](../application/activities.md) 里的那一项、[`openurl`](../application/openurl-event.md) 的 `e.activity`，可以用 `===` 比较，也可以拿它当 `Map`、`WeakMap` 的键。
- 在 `activitycreate` 里，它的 [`lifecycleState`](../activity/lifecyclestate.md) 是 `'created'`，[`contentView`](../activity/contentview.md) 和 [`windowInsets`](../activity/windowinsets.md) 是 `null`。
- 在 `activitydestroy` 里，它还在 `application.activities` 里，`contentView` 还是原来的内容；回调执行完之后它才被拿掉，见 [`activitydestroy`](../application/activitydestroy-event.md)。

## 示例

```js
/** @type {WeakMap<Activity, number>} */
const createdAt = new WeakMap();

application.addEventListener('activitycreate', (e) => {
  createdAt.set(e.activity, performance.now());
});

application.addEventListener('activitydestroy', (e) => {
  const start = createdAt.get(e.activity);
  if (start === undefined) return;
  console.log('页面活了', Math.round(performance.now() - start), '毫秒');
});
```

**效果**：按返回键关掉页面时，控制台输出这个页面从建好到销毁经过的毫秒数。

## 对应的 Android API

`Application.ActivityLifecycleCallbacks` 各个回调的参数 `activity`。

## 参见

- [`ActivityEvent`](../activity-event.md)
- [`Activity`](../activity.md)
- [`application.activities`](../application/activities.md)
