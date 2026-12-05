---
type: reference
---

# `OpenURLEvent()` 构造函数

**`OpenURLEvent()`** 构造函数创建一个 [`OpenURLEvent`](../open-url-event.md)。

`application` 派发的 `openurl` 由运行时创建。自己创建一个，派发到 `application` 上，`openurl` 的监听器就会被调用，系统那边什么都不发生。用来在测试里模拟一次打开。

## 语法

```
new OpenURLEvent(type, { activity })
new OpenURLEvent(type, { url, activity, cancelable })
```

### 参数

**`type`**

事件名，按 `String()` 转成字符串。模拟 `openurl` 时写 `'openurl'`。

**`options.url`**

可选，对应 [`url`](url.md)。按 `String()` 转成字符串，`null` 得到空串。不给是空串 `''`。

**`options.activity`**

必填，对应 [`activity`](activity.md)。一个 [`Activity`](../activity.md)，原样放进事件对象，不转换。

`Activity` 不能 `new`，要从 [`activitycreate`](../application/activitycreate-event.md) 或者 [`application.activities`](../application/activities.md) 里拿一个。

**`options.cancelable`**

可选，布尔值，按真假值转换。不给是 `false`。

### 返回值

新建的 `OpenURLEvent`。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'OpenURLEvent': 1 argument required, but only 0 present.`
- 没给 `activity`，或者整个 options 是 `null`、`undefined`：`Failed to construct 'OpenURLEvent': init.activity must be an Activity, got undefined`。
- `activity` 不是页面：比如传 `{}`，抛 `Failed to construct 'OpenURLEvent': init.activity must be an Activity, got Object`。
- 不带 `new`，当成函数调用。

## 示例

```js
application.addEventListener('openurl', (e) => {
  console.log('打开', e.url);
});

application.addEventListener('activitycreate', (e) => {
  application.dispatchEvent(new OpenURLEvent('openurl', {
    url: 'myapp://orders/42',
    activity: e.activity,
  }));
});
```

**效果**：系统建好页面时，控制台输出 `打开 myapp://orders/42`。系统那边什么都不发生。

## 对应的 Android API

没有对应的系统 API。页面收到一个带地址的 `Intent` 时，运行时创建这个事件对象。

## 参见

- [`OpenURLEvent`](../open-url-event.md)
- [`openurl`](../application/openurl-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md)：把自己建的事件派发出去
