---
type: reference
native: "android.app.Activity#moveTaskToBack"
---

# `Activity`：`moveTaskToBack()` 方法

**`moveTaskToBack()`** 方法把页面所在的任务移到后面，屏幕回到桌面或者上一个 App，页面不关。效果和用户按回桌面一样。任务是什么，见 [`finish()`](finish.md)。

## 语法

```
moveTaskToBack()
moveTaskToBack({ nonRoot })
```

### 参数

**`options`**

可选，一个对象。不传、传 `null` 或 `undefined` 都当成空对象。

**`options.nonRoot`**

布尔值，按 `Boolean()` 转换，默认 `false`。

- `false`：只有这个页面是它的任务里的第一个页面时才移，不是第一个时什么都不做，返回 `false`。
- `true`：不管这个页面是任务里的第几个，都移。

### 返回值

布尔值：任务移到了后面，或者本来就在后面，是 `true`；没有移是 `false`。

### 异常

**`TypeError`**

`options` 不是对象：`Failed to execute 'moveTaskToBack' on 'Activity': the options are not an object, got true`。

**`DOMException`**

页面已经销毁时调用，抛 `InvalidStateError`：`Failed to execute 'moveTaskToBack' on 'Activity': the activity has been destroyed`。

## 说明

- 页面不关，JS 里的状态都在。页面离开前台，派发 [`pause`](pause-event.md)、[`stop`](stop-event.md)，[`lifecycleState`](lifecyclestate.md) 变成 `'created'`。
- 用户再从桌面或「最近使用的应用」打开 App，回到的是同一个页面：派发 [`start`](start-event.md)、[`resume`](resume-event.md)，不派发 [`activitycreate`](../application/activitycreate-event.md)。

## 示例

### 按返回键时退到后台，不关页面

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.handlesBack = true;
  activity.addEventListener('back', () => {
    console.log(activity.moveTaskToBack());
  });
});
```

**效果**：用户按返回键，App 退到后台，页面不关，控制台输出 `true`。再打开 App，回到原来的页面。

## 对应的 Android API

`Activity.moveTaskToBack(boolean nonRoot)`。Java 的参数按位置传，这里是 options 的 `nonRoot`，不传时是 `false`。

## 参见

- [`finish()`](finish.md)：关掉页面
- [`handlesBack`](handlesback.md)：由 JS 处理返回键
- [处理页面和它的生命周期](../../guides/activities.md#知道页面进了后台回到前台)
