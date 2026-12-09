---
type: reference
---

# `ChannelBlockChangeEvent()` 构造函数

**`ChannelBlockChangeEvent()`** 构造函数创建一个 [`ChannelBlockChangeEvent`](../channel-block-change-event.md)。

`application.notificationManager` 派发的 `channelblockchange` 由运行时创建。自己创建一个，派发到 `application.notificationManager` 上，`channelblockchange` 的监听器就会被调用，系统那边什么都不发生。

## 语法

```
new ChannelBlockChangeEvent(type, { channelId })
new ChannelBlockChangeEvent(type, { channelId, isBlocked, cancelable })
```

### 参数

**`type`**

事件名，按 `String()` 转成字符串。运行时派发的是 `'channelblockchange'`。

**`options.channelId`**

必须给，对应 [`channelId`](channelid.md)。按 `String()` 转成字符串，`null` 得到空串。

**`options.isBlocked`**

可选，对应 [`isBlocked`](isblocked.md)。布尔值，按真假值转换。不给是 `false`。

**`options.cancelable`**

可选，布尔值，按真假值转换。不给是 `false`。

值是 `undefined` 的成员当作没给。

### 返回值

新建的 `ChannelBlockChangeEvent`。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'ChannelBlockChangeEvent': 1 argument required, but only 0 present.`
- 没给 `channelId`，或者整个 options 是 `null`、`undefined`：`Failed to construct 'ChannelBlockChangeEvent': init.channelId is required`
- 不带 `new`，当成函数调用。

## 示例

```js
const event = new ChannelBlockChangeEvent('channelblockchange', { channelId: 'orders', isBlocked: true });
console.log(event.channelId, event.isBlocked);
```

**结果**：控制台输出 `orders true`。在 Pixel 6（Android 17）上验证过。

```js
const manager = application.notificationManager;
manager.addEventListener('channelblockchange', (e) => {
  console.log('收到', e.channelId, e.isBlocked);
});
manager.dispatchEvent(new ChannelBlockChangeEvent('channelblockchange', { channelId: 'promotions' }));
```

**结果**：控制台输出 `收到 promotions false`。自己派发的事件当场执行监听器，渠道本身不受影响。

## 对应的 Android API

没有对应的系统 API。运行时收到 `ACTION_NOTIFICATION_CHANNEL_BLOCK_STATE_CHANGED` 广播时建这个事件对象。

## 参见

- [`ChannelBlockChangeEvent`](../channel-block-change-event.md)
- [`channelblockchange`](../notification-manager/channelblockchange-event.md)
- [`dispatchEvent()`](../event-target/dispatchevent.md)：把自己建的事件派发出去
