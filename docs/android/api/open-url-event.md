---
type: reference
native: android.content.Intent
status: partial
---

# `OpenURLEvent`

**`OpenURLEvent`** 是 `application` 上 [`openurl`](application/openurl-event.md) 事件的事件对象：一条链接打开了本 App。它带着这条链接的地址 [`url`](open-url-event/url.md)，和收到它的页面 [`activity`](open-url-event/activity.md)。

**继承关系**：[`Event`](../../api/event.md) → `OpenURLEvent`

## 构造函数

[`OpenURLEvent()`](open-url-event/constructor.md)

自己建一个事件对象，用 `dispatchEvent()` 派发，在测试里模拟一次打开。`activity` 必须给。

## 实例属性

还继承 [`Event`](../../api/event.md) 的属性。

| 属性 | 说明 |
| --- | --- |
| [`url`](open-url-event/url.md) <small>只读</small> | 系统给的完整地址，原样 |
| [`activity`](open-url-event/activity.md) <small>只读</small> | 收到这条链接的页面 |

属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它们，要直接读。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`Application`](application.md) | [`openurl`](application/openurl-event.md) |

运行时派发的 `openurl` 不能取消：`cancelable` 是 `false`，`preventDefault()` 不起作用。`target` 是 `application`。

## 示例

```js
application.addEventListener('openurl', (e) => {
  console.log(e instanceof OpenURLEvent, e.url, application.activities.includes(e.activity));
});
```

**效果**：App 开着时被 `myapp://orders/42` 打开，控制台输出 `true myapp://orders/42 true`。

## 对应的 Android API

打开页面的 `Intent`：`url` 是 `intent.getData()` 的字符串，`activity` 是收到这个 `Intent` 的页面（`getIntent()` 所在的页面，或者 `onNewIntent()` 被调用的页面）。

## 参见

- [`openurl`](application/openurl-event.md)
- [处理打开 App 的链接](../guides/open-links.md)
- [`openURL()`](application/openurl.md)：反过来，从本 App 打开一个网址
