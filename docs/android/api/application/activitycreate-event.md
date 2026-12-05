---
type: reference
native: "android.app.Application.ActivityLifecycleCallbacks#onActivityPostCreated"
---

# `Application`：`activitycreate` 事件

**`activitycreate`** 事件在系统建好一个页面、还没画第一帧时派发。建界面的代码写在这个事件的回调里。

## 语法

```
application.addEventListener('activitycreate', (event) => { })
```

## 事件对象

[`ActivityEvent`](../activity-event.md)：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| [`activity`](../activity-event/activity.md) | [`Activity`](../activity.md) | 建好的页面 |

`target` 是 `application`。`cancelable` 是 `false`，`preventDefault()` 没有效果。

## 什么时候派发

系统建好页面（页面的 `onCreate` 执行完）之后、页面显示出来之前，**当场**派发：回调执行完，系统才接着把页面显示出来。

- **第一个页面在 `main.js` 的顶层执行完之后才来。** 所以在顶层注册的监听器一定收得到第一个页面。
- **回调里写进 [`contentView`](../activity/contentview.md) 的内容赶得上第一帧**，页面第一次显示时就有它（在 Pixel 6（Android 17）上实测）。
- **回调里订的 `start`、`resume` 收得到页面第一次的 `start`、`resume`。** 页面上的事件订阅之前已经发生的不会补发，所以页面上的事件要在这个回调里订。
- 派发时 [`application.activities`](activities.md) 里已经有这个页面。
- 这一刻页面的 [`lifecycleState`](../activity/lifecyclestate.md) 是 `'created'`，[`windowInsets`](../activity/windowinsets.md) 是 `null`（窗口还没挂到屏幕上，边衬要等第一次 [`windowinsetschange`](../activity/windowinsetschange-event.md)），`contentView` 是 `null`。
- 页面是被一条链接打开的，[`openurl`](openurl-event.md) 在这个事件之后派发。
- 每来一个新页面派发一次。最后一个页面关了、用户再打开 App 时，进程还在的话 `main.js` 不再执行，只派发一次新的 `activitycreate`。
- 配置变化（转屏、切深色模式）不会重建页面，所以不会因为配置变化再派发一次。
- 只为 App 自己的页面派发。第三方 SDK 自己打开的页面没有这个事件。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  console.log(activity.lifecycleState, activity.windowInsets, application.activities.length);

  const label = new TextView();
  label.text = '第一帧就有的字';
  label.paddingTop = 80;
  activity.contentView = label;

  activity.addEventListener('resume', () => console.log('到前台了'));
});
```

**效果**

- 页面建好时，控制台输出 `created null 1`。
- 页面第一次显示时就有「第一帧就有的字」。
- 接着控制台输出 `到前台了`。

## 对应的 Android API

`Application.ActivityLifecycleCallbacks.onActivityPostCreated()`。Java 一般在页面子类的 `onCreate()` 里调 `setContentView()`；JS 不写页面的子类，在这个事件里写 `activity.contentView`。

## 参见

- [`activitydestroy`](activitydestroy-event.md)：页面要销毁时
- [`ActivityEvent`](../activity-event.md)
- [`Activity`](../activity.md)
- [运行时怎么工作](../how-it-works.md#页面会来也会走)
- [处理页面和它的生命周期](../../guides/activities.md)
