---
type: reference
native: "android.app.NotificationManager#getActiveNotifications"
---

# `NotificationManager`：`activeNotifications` 属性

**`activeNotifications`** 只读属性是本 App 现在显示在通知栏里的通知。

## 值

一个冻结的数组，每项是一个冻结的对象，有下面几个成员：

| 成员 | 类型 | 意思 |
| --- | --- | --- |
| `id` | 数 | 发的时候给 [`notify()`](notify.md) 的 `id` |
| `tag` | 字符串或 `null` | 发的时候给的 `tag`，没给是 `null` |
| `channelId` | 字符串 | 它所在的渠道 |
| `postTime` | 数 | 发出去的时刻，毫秒，从 1970 年 1 月 1 日（UTC）算起，和 `Date.now()` 同一个钟 |
| `data` | 任意 | 这条通知的 [`data`](../a-notification/data.md)，没给是 `null` |

- 可读：是。每次读都向系统问一次，得到一个新的数组。
- 可写：否。给它赋值抛 `TypeError`；数组和每一项都是冻结的。
- 只有本 App 的通知，只有现在还显示着的：被用户划掉的、被 [`cancel()`](cancel.md) 取消的不在里面。
- 显示和去掉都是系统稍后做的：刚 `notify()` 完，里面不一定已经有那一条；刚 `cancel()` 完，那一条可能还在。等一会儿再读就对了。在 Pixel 6（Android 17）上验证过。
- 用户没让本 App 显示通知时发的通知，不在里面。
- `data` 每次读都是新的一份。

## 示例

### 看某个订单的通知还在不在

```js
const manager = application.notificationManager;
const shown = manager.activeNotifications.some((n) => n.tag === 'order' && n.id === 1024);
console.log(shown ? '还在通知栏里' : '不在了');
```

**结果**：`id` 是 `1024`、`tag` 是 `'order'` 的通知还显示着时输出 `还在通知栏里`，否则输出 `不在了`。

## 对应的 Android API

`NotificationManager.getActiveNotifications()`。Java 返回 `StatusBarNotification` 的数组，这里每项只有上面五个成员：`id` 是 `getId()`，`tag` 是 `getTag()`，`channelId` 是 `getNotification().getChannelId()`，`postTime` 是 `getPostTime()`。

## 参见

- [`notify()`](notify.md)
- [`cancel()`](cancel.md)
