---
type: reference
native: androidx.webkit.WebMessageCompat
---

# `WebContentsIpcMessageEvent`

**`WebContentsIpcMessageEvent`** represents a message the web page's preload script sent with `ipcRenderer.send()`.

The [`ipc-message`](web-contents/ipc-message-event.md) event of [`WebContents`](web-contents.md) is this class. Any script in the web page can send such a message, so treat the channel name and the arguments as untrusted input.

**Inheritance**: [`Event`](../../api/event.md) → `WebContentsIpcMessageEvent`

## Constructor

[`WebContentsIpcMessageEvent()`](web-contents-ipc-message-event/constructor.md)

Creates a `WebContentsIpcMessageEvent`. The runtime creates one itself when it fires `ipc-message`; app code can use it to build an event object and fire it with [`dispatchEvent()`](../../api/event-target/dispatchevent.md) to try out a listener.

## Instance properties

Also inherits the properties of [`Event`](../../api/event.md); the most commonly used are `type` and `target`. The properties below are read-only; assigning to them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`channel`](web-contents-ipc-message-event/channel.md) <small>read-only</small> | The channel name |
| [`args`](web-contents-ipc-message-event/args.md) <small>read-only</small> | The arguments after the channel name |

These properties live on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't include them, so read them one by one. See [Events with fields](../../api/event.md#events-with-fields).

## Events that use this class

| Object | Events |
| --- | --- |
| [`WebContents`](web-contents.md) | [`ipc-message`](web-contents/ipc-message-event.md) |

It can't be canceled.

## Examples

```js
/** @param {WebContents} contents */
function logMessages(contents) {
  contents.addEventListener('ipc-message', (e) => {
    console.log(e.channel, JSON.stringify(e.args));
  });
}
```

**Effect**: when the preload script runs `ipcRenderer.send('say', 'hi', { at: 1 })`, the app's console prints `say ["hi",{"at":1}]`.

## Corresponding Android API

`WebMessageCompat` from AndroidX `webkit`: a message sent by the web page arrives through `WebViewCompat.WebMessageListener.onPostMessage()`, and `getData()` is a piece of text. The runtime splits it into the channel name and the arguments.

## See also

- [`ipc-message`](web-contents/ipc-message-event.md): when it is fired
- [Letting the web page and the app message each other](../guides/web-page-messaging.md)
