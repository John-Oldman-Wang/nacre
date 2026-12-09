---
type: reference
native: "android.widget.Toast#cancel"
---

# `Toast`：`cancel()` 方法

**`cancel()`** 方法收起正在显示的提示，或者把还在排队的提示拿出系统的队列。

## 语法

```
cancel()
```

### 参数

无。

### 返回值

无（`undefined`）。

### 异常

无。

## 说明

- 提示正在显示：马上收起，之后派发 [`close`](close-event.md)（在 Pixel 6 上从调 `cancel()` 到收到 `close` 实测约 0.3 秒）。下一条排着的提示接着显示。
- 提示还在排队：拿出队列。它不显示，不派发 [`show`](show-event.md) 和 `close`。
- 还没调过 [`show()`](show.md)，或者提示已经收起：什么都不做，不报错。
- `cancel()` 之后可以再调 `show()`，提示重新排队。

## 示例

```js
const uploading = new Toast({ text: '正在上传', duration: 'long' });
uploading.addEventListener('close', () => {
  console.log('收起了');
});
uploading.show();
setTimeout(() => {
  uploading.cancel();
}, 1000);
```

**效果**：「正在上传」显示约 1 秒就收起，控制台输出 `收起了`。

## 对应的 Android API

`Toast.cancel()`。

## 参见

- [`show()`](show.md)：交给系统显示
- [`close`](close-event.md) 事件：提示收起了
