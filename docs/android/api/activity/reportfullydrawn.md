---
type: reference
native: "android.app.Activity#reportFullyDrawn"
---

# `Activity`：`reportFullyDrawn()` 方法

**`reportFullyDrawn()`** 方法告诉系统：页面已经画出了用户开始使用所需要的全部内容。系统用这个时刻衡量 App 启动用了多久。

页面的第一帧往往只有空的框架，列表、图片还在从网络或文件里取。等这些内容显示出来之后再调它，系统量出来的就是用户真正能用上 App 的时间。

## 语法

```
reportFullyDrawn()
```

### 参数

无。

### 返回值

无（`undefined`）。

### 异常

**`DOMException`**

页面已经销毁时调用，抛 `InvalidStateError`：`Failed to execute 'reportFullyDrawn' on 'Activity': the activity has been destroyed`。

## 说明

- 屏幕上看不到变化。它只影响系统对启动时间的统计。
- 调用之后，系统日志（logcat）里有一行 `Fully drawn`，带着从启动到这一刻用了多久；Google Play 管理中心的 Android Vitals 也用这个时刻统计启动时间。**未在真机验证。**

## 示例

### 数据取回来、显示出来之后告诉系统

```js
application.addEventListener('activitycreate', async (e) => {
  const activity = e.activity;
  const label = new TextView();
  label.text = '加载中';
  label.textSize = 24;
  activity.contentView = label;

  const res = await fetch('https://example.com/');
  label.text = res.ok ? '加载完成' : '加载失败';
  if (activity.lifecycleState !== 'destroyed') activity.reportFullyDrawn();
});
```

**效果**

- 页面先显示 `加载中`，取回之后显示 `加载完成`。
- 系统日志里有一行 `Fully drawn`。**未在真机验证。**
- 取回之前页面已经销毁时，不调用，也不抛异常。

## 对应的 Android API

`Activity.reportFullyDrawn()`。

## 参见

- [`lifecycleState`](lifecyclestate.md)：判断页面是不是已经销毁
- [处理页面和它的生命周期](../../guides/activities.md)
