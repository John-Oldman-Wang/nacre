---
type: reference
---

# `WebSocket`: `ping()` method

The **`ping()`** method returns a Promise that always rejects with `NotSupportedError`. It sends nothing and doesn't affect the connection.

To confirm that the connection still works, agree on a heartbeat message with the server: send one periodically, and have the server answer each one. See [Checking whether the connection still works](../../guides/websocket.md#checking-whether-the-connection-still-works).

## Syntax

```
ping()
```

### Parameters

None.

### Return value

A Promise that always rejects, with a [`DOMException`](../dom-exception.md) whose `name` is `'NotSupportedError'` (measured on a device) and whose `message` is `ping: not supported on Android (OkHttp has no manual ping)`.

### Exceptions

Does not throw directly.

## Examples

```js
const ws = new WebSocket('wss://echo.websocket.org');
ws.addEventListener('open', () => {
  ws.ping().catch((err) => console.log(err.name));
});
```

**Result**: once connected, logs `NotSupportedError`.

## Differences from the web

The web has no such method.

## See also

- [Checking whether the connection still works](../../guides/websocket.md#checking-whether-the-connection-still-works): checking the connection with a heartbeat message
- [Keeping a long-lived connection](../../guides/websocket.md#keeping-a-long-lived-connection)
