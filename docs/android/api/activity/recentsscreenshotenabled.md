---
type: reference
native: "android.app.Activity#setRecentsScreenshotEnabled"
---

# `Activity`：`recentsScreenshotEnabled` 属性

**`recentsScreenshotEnabled`** 属性表示「最近使用的应用」里，这个页面所在任务的卡片上显示不显示页面的截图。「最近使用的应用」里一张卡片是一个任务，任务是什么见 [`finish()`](finish.md)。

> **注意**：从 Android 13 起才有这个属性。Android 11、12 上页面没有它，用之前先判断 `'recentsScreenshotEnabled' in activity`。

## 值

布尔值。

- 可读：是。读回的是写进去的值。
- 可写：是。
- 默认值：`true`。
- `true`：卡片上显示页面的截图。
- `false`：离开 App 之后，卡片上不显示截图，是一张空白的卡片。在 App 里直接打开「最近使用的应用」时，卡片是 App 当时的画面，内容照样看得见。截屏、录屏照常。要连截屏、录屏里也看不到内容，用 [`isSecure`](issecure.md)。
- 只有 JS 自己会改它，所以没有变化事件。
- 页面销毁之后照样能读能写，读回最后写进去的值，但不再起作用。

### 写错时

没有写错的情况：写进去的值按 `Boolean()` 转换。写 `1` 得到 `true`，写 `0`、`''`、`null` 得到 `false`，写字符串 `'false'` 得到 `true`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  if ('recentsScreenshotEnabled' in activity) {
    activity.recentsScreenshotEnabled = false;
    console.log(activity.recentsScreenshotEnabled);
  }
});
```

**效果**

- Android 13 起，控制台输出 `false`；更老的系统上什么都不输出。
- 回到桌面之后再打开「最近使用的应用」，这个 App 的卡片是空白的。

## 对应的 Android API

`Activity.setRecentsScreenshotEnabled(boolean)`。Java 只有设置的方法，没有读的方法；这里是可读写的属性，读回的是 JS 写进去的值。

## 参见

- [`isSecure`](issecure.md)：截屏、录屏里也不显示这个页面
- [`Activity`](../activity.md)
