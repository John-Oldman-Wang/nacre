---
type: reference
---

# `ChannelBlockChangeEvent()` constructor

The **`ChannelBlockChangeEvent()`** constructor creates a [`ChannelBlockChangeEvent`](../channel-block-change-event.md).

The `channelblockchange` dispatched by `application.notificationManager` is created by the runtime. Create one yourself and dispatch it on `application.notificationManager`, and the `channelblockchange` listeners are called; nothing happens on the system side.

## Syntax

```
new ChannelBlockChangeEvent(type, { channelId })
new ChannelBlockChangeEvent(type, { channelId, isBlocked, cancelable })
```

### Parameters

**`type`**

The event name, converted to a string with `String()`. The runtime dispatches `'channelblockchange'`.

**`options.channelId`**

Required. Corresponds to [`channelId`](channelid.md). Converted to a string with `String()`; `null` gives an empty string.

**`options.isBlocked`**

Optional. Corresponds to [`isBlocked`](isblocked.md). A boolean, converted by truthiness. If omitted, it is `false`.

**`options.cancelable`**

Optional boolean, converted by truthiness. If omitted, it is `false`.

Members whose value is `undefined` are treated as omitted.

### Return value

The new `ChannelBlockChangeEvent`.

### Exceptions

**`TypeError`**

- No event name passed: `Failed to construct 'ChannelBlockChangeEvent': 1 argument required, but only 0 present.`
- No `channelId`, or the whole options is `null` or `undefined`: `Failed to construct 'ChannelBlockChangeEvent': init.channelId is required`
- Called as a function, without `new`.

## Examples

```js
const event = new ChannelBlockChangeEvent('channelblockchange', { channelId: 'orders', isBlocked: true });
console.log(event.channelId, event.isBlocked);
```

**Result**: The console prints `orders true`. Verified on a Pixel 6 (Android 17).

```js
const manager = application.notificationManager;
manager.addEventListener('channelblockchange', (e) => {
  console.log('Received', e.channelId, e.isBlocked);
});
manager.dispatchEvent(new ChannelBlockChangeEvent('channelblockchange', { channelId: 'promotions' }));
```

**Result**: The console prints `Received promotions false`. An event you dispatch yourself runs the listeners right away; the channel itself isn't affected.

## Corresponding Android API

There is no corresponding system API. The runtime creates this event object when it receives the `ACTION_NOTIFICATION_CHANNEL_BLOCK_STATE_CHANGED` broadcast.

## See also

- [`ChannelBlockChangeEvent`](../channel-block-change-event.md)
- [`channelblockchange`](../notification-manager/channelblockchange-event.md)
- [`dispatchEvent()`](../event-target/dispatchevent.md): dispatches an event you created
