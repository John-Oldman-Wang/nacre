---
type: reference
---

# `WebContentsIpcMessageEvent()` 构造函数

**`WebContentsIpcMessageEvent()`** 构造函数创建一个 [`WebContentsIpcMessageEvent`](../web-contents-ipc-message-event.md)。

## 语法

```
new WebContentsIpcMessageEvent(type)
new WebContentsIpcMessageEvent(type, { channel, args, cancelable })
```

### 参数

**`type`**

事件名，按 `String()` 转成字符串。运行时派发的是 `'ipc-message'`。

**`options.channel`**

可选，对应 [`channel`](channel.md)。字符串，按 `String()` 转换，`null` 得到空串。不给是 `''`。

**`options.args`**

可选，对应 [`args`](args.md)。数组，或者别的可迭代对象（转成数组）。元素原样保存。不给是空数组，每次新建一个。

**`options.cancelable`**

可选，布尔值，按真假值转换。不给是 `false`。

整个 options 是 `null` 或 `undefined` 时等于空对象；值是 `undefined` 的成员当作没给。

### 返回值

新建的 `WebContentsIpcMessageEvent`。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'WebContentsIpcMessageEvent': 1 argument required, but only 0 present.`
- `args` 不是可迭代对象：`WebContentsIpcMessageEvent: init.args must be an array, got 5`，最后是传进来的值。
- 不带 `new`，当成函数调用。

## 示例

```js
const event = new WebContentsIpcMessageEvent('ipc-message', { channel: 'say', args: ['hi', { at: 1 }] });
console.log(event.channel, event.args.length, event.args[0]);
console.log(new WebContentsIpcMessageEvent('ipc-message').args.length);
```

**结果**：控制台输出 `say 2 hi`，然后输出 `0`。

```js
const web = new WebView();
web.webContents.addEventListener('ipc-message', (e) => {
  console.log('收到:', e.channel);
});
const result = web.webContents.dispatchEvent(new WebContentsIpcMessageEvent('ipc-message', { channel: 'say', args: ['hi'] }));
console.log(result);
```

**结果**：控制台输出 `收到: say`，然后输出 `true`。自己派发的事件当场执行监听器，不需要把 `WebView` 放进页面，网页本身不受影响。

## 对应的 Android API

没有对应的系统 API。网页的消息从 AndroidX `webkit` 的 `WebMessageListener.onPostMessage()` 进来，运行时拆出频道名和参数，建这个事件对象。

## 参见

- [`WebContentsIpcMessageEvent`](../web-contents-ipc-message-event.md)
- [`ipc-message`](../web-contents/ipc-message-event.md)
- [`dispatchEvent()`](../../../api/event-target/dispatchevent.md)：把自己建的事件派发出去
