---
type: reference
---

# `WebContents`：`isLoading()` 方法

**`isLoading()`** 方法返回网页是不是正在加载。

## 语法

```
isLoading()
```

### 参数

无。

### 返回值

布尔值。

- 从 [`did-start-loading`](did-start-loading-event.md) 到 [`did-stop-loading`](did-stop-loading-event.md) 之间是 `true`，其余时候是 `false`。
- 调 `loadURL()` 之后，系统真正开始加载之前的那一小段时间里还是 `false`。要等加载完，用 `loadURL()` 返回的 `Promise`，不要轮询它。
- 只改了 `#` 后面的部分的加载不算加载，一直是 `false`。
- 视图自由时是 `false`。

### 异常

**`DOMException`**

网页已经销毁：`name` 是 `InvalidStateError`，`Failed to execute 'isLoading' on 'WebContents': the web contents is destroyed`。

## 示例

```js
/** @param {WebContents} contents @param {View} spinner */
function showSpinner(contents, spinner) {
  contents.addEventListener('did-start-loading', () => { spinner.visibility = 'visible'; });
  contents.addEventListener('did-stop-loading', () => { spinner.visibility = 'gone'; });
  spinner.visibility = contents.isLoading() ? 'visible' : 'gone';
}
```

**效果**：网页加载期间 `spinner` 显示，不再加载时隐藏。

## 对应的 Android API

Java 没有对应的方法：`WebViewClient.onPageStarted()` 和 `onPageFinished()`（或者加载出错）之间是 `true`。写法照 Electron 的 `contents.isLoading()`。

## 参见

- [`did-start-loading`](did-start-loading-event.md)、[`did-stop-loading`](did-stop-loading-event.md)
