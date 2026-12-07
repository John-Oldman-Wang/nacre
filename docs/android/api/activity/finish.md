---
type: reference
native: "android.app.Activity#finish"
---

# `Activity`：`finish()` 方法

**`finish()`** 方法关掉页面。页面所在的任务留在「最近使用的应用」里。

任务是系统把一个 App 打开的页面按打开的顺序放在一起的一组；「最近使用的应用」里的一张卡片就是一个任务。

## 语法

```
finish()
```

### 参数

无。

### 返回值

无（`undefined`）。

### 异常

**`DOMException`**

页面已经销毁时调用，抛 `InvalidStateError`：`Failed to execute 'finish' on 'Activity': the activity has been destroyed`。

## 说明

- 不当场关。调用返回之后，系统销毁页面，[`application`](../application.md) 上派发 [`activitydestroy`](../application/activitydestroy-event.md)。
- 关掉的是 App 的最后一个页面时，屏幕回到桌面，运行时照常运行，JS 里的状态都还在。用户再打开 App 时，系统建一个新的页面，派发一次新的 [`activitycreate`](../application/activitycreate-event.md)，`main.js` 不再执行。
- 关掉之后要把任务也从「最近使用的应用」里拿掉，用 [`finishAndRemoveTask()`](finishandremovetask.md)。只想回到桌面、不关页面，用 [`moveTaskToBack()`](movetasktoback.md)。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const close = new TextView();
  close.text = '关闭';
  close.textSize = 24;
  close.addEventListener('click', () => activity.finish());
  activity.contentView = close;
});

application.addEventListener('activitydestroy', () => {
  console.log('页面关掉了');
});
```

**效果**：用户点「关闭」，页面关掉，屏幕回到桌面，控制台输出 `页面关掉了`。

## 对应的 Android API

`Activity.finish()`。

## 参见

- [`finishAndRemoveTask()`](finishandremovetask.md)：关掉页面，把任务也拿掉
- [`moveTaskToBack()`](movetasktoback.md)：退到后台，不关页面
- [`activitydestroy`](../application/activitydestroy-event.md)
- [处理页面和它的生命周期](../../guides/activities.md#页面关了之后再打开)
