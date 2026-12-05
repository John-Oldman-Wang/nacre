---
type: reference
---

# `WebContentsIpcMessageEvent()` constructor

The **`WebContentsIpcMessageEvent()`** constructor creates a [`WebContentsIpcMessageEvent`](../web-contents-ipc-message-event.md).

## Syntax

```
new WebContentsIpcMessageEvent(type)
new WebContentsIpcMessageEvent(type, { channel, args, cancelable })
```

### Parameters

**`type`**

The event name, converted to a string with `String()`. The runtime fires `'ipc-message'`.

**`options.channel`**

Optional. Corresponds to [`channel`](channel.md). A string, converted with `String()`; `null` gives an empty string. When omitted, it is `''`.

**`options.args`**

Optional. Corresponds to [`args`](args.md). An array, or another iterable object (converted to an array). The elements are stored as given. When omitted, it is an empty array, a new one each time.

**`options.cancelable`**

Optional. A boolean, converted by truthiness. When omitted, it is `false`.

When the whole options object is `null` or `undefined`, it is treated as an empty object; a member whose value is `undefined` is treated as not given.

### Return value

The new `WebContentsIpcMessageEvent`.

### Exceptions

**`TypeError`**

- No event name is passed: `Failed to construct 'WebContentsIpcMessageEvent': 1 argument required, but only 0 present.`
- `args` isn't an iterable object: `WebContentsIpcMessageEvent: init.args must be an array, got 5`, ending with the value that was passed in.
- It is called as a function, without `new`.

## Examples

```js
const event = new WebContentsIpcMessageEvent('ipc-message', { channel: 'say', args: ['hi', { at: 1 }] });
console.log(event.channel, event.args.length, event.args[0]);
console.log(new WebContentsIpcMessageEvent('ipc-message').args.length);
```

**Result**: the console prints `say 2 hi`, then `0`.

```js
const web = new WebView();
web.webContents.addEventListener('ipc-message', (e) => {
  console.log('Received:', e.channel);
});
const result = web.webContents.dispatchEvent(new WebContentsIpcMessageEvent('ipc-message', { channel: 'say', args: ['hi'] }));
console.log(result);
```

**Result**: the console prints `Received: say`, then `true`. An event you fire yourself runs the listeners right away. The `WebView` doesn't need to be in an activity, and the web page itself isn't affected.

## Corresponding Android API

There is no corresponding system API. A message from the web page arrives through `WebMessageListener.onPostMessage()` of AndroidX `webkit`, and the runtime extracts the channel name and arguments and creates this event object.

## See also

- [`WebContentsIpcMessageEvent`](../web-contents-ipc-message-event.md)
- [`ipc-message`](../web-contents/ipc-message-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md): fire an event you created yourself
