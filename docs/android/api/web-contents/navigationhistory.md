---
type: reference
native: "android.webkit.WebView#goBack"
---

# `WebContents`：`navigationHistory` 属性

**`navigationHistory`** 只读属性是这张网页的后退和前进。它有 `canGoBack()`、`canGoForward()`、`goBack()`、`goForward()` 四个方法。

## 值

一个对象，有下面四个方法。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 每次读是同一个对象。

后退和前进的记录在网页里：用户在网页里点链接、App 调 [`loadURL()`](loadurl.md) 都会加一条。

## `navigationHistory.canGoBack()`

### 语法

```
navigationHistory.canGoBack()
```

### 返回值

布尔值。有上一张网页可以退回去时是 `true`。视图自由时是 `false`。

### 异常

**`DOMException`**

网页已经销毁：`name` 是 `InvalidStateError`，`Failed to execute 'canGoBack' on 'WebContents': the web contents is destroyed`。

## `navigationHistory.canGoForward()`

### 语法

```
navigationHistory.canGoForward()
```

### 返回值

布尔值。后退过、还有下一张网页可以回去时是 `true`。视图自由时是 `false`。

### 异常

**`DOMException`**

网页已经销毁：`name` 是 `InvalidStateError`，`Failed to execute 'canGoForward' on 'WebContents': the web contents is destroyed`。

## `navigationHistory.goBack()`

退回上一张网页。派发一轮加载事件，不派发 `will-navigate`。不能后退时什么都不做，不报错。

### 语法

```
navigationHistory.goBack()
```

### 返回值

无（`undefined`）。退回去的网页什么时候加载完，听 [`did-stop-loading`](did-stop-loading-event.md)。

### 异常

**`DOMException`**

`name` 是 `InvalidStateError`：

- `WebView` 还没放进页面：`Failed to execute 'goBack': the view is not attached to an activity`。
- 网页已经销毁：`Failed to execute 'goBack' on 'WebContents': the web contents is destroyed`。
- 网页的进程没了：`Failed to execute 'goBack' on 'WebContents': the web page's process is gone; create a new WebView`。

## `navigationHistory.goForward()`

回到后退之前的那一张网页。派发一轮加载事件，不派发 `will-navigate`。不能前进时什么都不做，不报错。

### 语法

```
navigationHistory.goForward()
```

### 返回值

无（`undefined`）。

### 异常

和 `goBack()` 相同，引号里的方法名是 `goForward`。

## 示例

### 后退到上一张网页

```js
/** @param {string} title */
const page = (title) => 'data:text/html;charset=utf-8,' + encodeURIComponent('<title>' + title + '</title>');

/** @param {WebContents} contents */
async function visitTwo(contents) {
  await contents.loadURL(page('first'));
  await contents.loadURL(page('second'));
  const history = contents.navigationHistory;
  console.log(history.canGoBack(), history.canGoForward());
  history.goBack();
}
```

**结果**：控制台输出 `true false`。之后网页退回 `first`，`canGoBack()` 变成 `false`，`canGoForward()` 变成 `true`。

### 用返回键让网页后退

```js
/** @param {Activity} activity @param {WebContents} contents */
function backInPage(activity, contents) {
  activity.handlesBack = true;
  activity.addEventListener('back', () => {
    if (contents.navigationHistory.canGoBack()) contents.navigationHistory.goBack();
  });
}
```

**效果**：用户按返回键或者做返回手势时，网页能后退就后退。返回键的写法见[处理返回键和返回手势](../../guides/back.md)。**未在真机验证。**

## 对应的 Android API

`WebView.canGoBack()`、`canGoForward()`、`goBack()`、`goForward()`。写法照 Electron 的 `contents.navigationHistory`。

## 参见

- [后退、前进、刷新](../../guides/web-pages.md#后退前进刷新)
- [`reload()`](reload.md)
