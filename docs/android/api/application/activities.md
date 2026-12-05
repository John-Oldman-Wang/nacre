---
type: reference
---

# `Application`：`activities` 属性

**`activities`** 只读属性是 App 现在有的页面。

## 值

[`Activity`](../activity.md) 的数组，可能是空的。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 数组是冻结的。页面没有增减时，每次读到的是同一个数组；有了增减，读到的是一个新的数组。
- 按页面建好的先后排列。
- `main.js` 顶层执行时是空数组：系统在 `main.js` 执行完之后才建第一个页面。
- [`activitycreate`](activitycreate-event.md) 派发时，数组里已经有这个新页面。
- [`activitydestroy`](activitydestroy-event.md) 派发时，数组里还有这个页面；派发完之后才把它拿掉。
- 最后一个页面关了之后是空数组，运行时照常运行。
- 只包括 App 自己的页面。第三方 SDK 自己打开的页面不在里面，也不派发 `activitycreate`。

要知道它什么时候变了，监听 `activitycreate` 和 `activitydestroy`。

## 示例

```js
console.log('顶层', application.activities.length);

application.addEventListener('activitycreate', (e) => {
  const list = application.activities;
  console.log('建好了', list.length, list.includes(e.activity), Object.isFrozen(list));
});
```

**结果**：控制台先输出 `顶层 0`；第一个页面建好时输出 `建好了 1 true true`。

## 对应的 Android API

没有直接对应的 Java 方法。Java 要自己在 `Application.ActivityLifecycleCallbacks` 的 `onActivityCreated` 里记下页面、在 `onActivityDestroyed` 里拿掉，运行时替 JS 记好了。

## 参见

- [`activitycreate`](activitycreate-event.md)、[`activitydestroy`](activitydestroy-event.md)
- [`Activity`](../activity.md)
- [运行时怎么工作](../how-it-works.md#页面会来也会走)
