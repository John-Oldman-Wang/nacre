---
type: reference
native: "android.webkit.WebView#getTitle"
---

# `WebContents`：`getTitle()` 方法

**`getTitle()`** 方法返回当前网页的标题，也就是网页的 `<title>`。

## 语法

```
getTitle()
```

### 参数

无。

### 返回值

字符串。

- 加载完之后是网页的标题。网页的脚本改了 `document.title`，读到的是改过的。
- 视图自由时、没有标题时是 `''`。
- 标题变了时派发 [`page-title-updated`](page-title-updated-event.md)，事件可能在 `loadURL()` 兑现之后才到。要跟着标题变，监听这个事件。

### 异常

**`DOMException`**

网页已经销毁：`name` 是 `InvalidStateError`，`Failed to execute 'getTitle' on 'WebContents': the web contents is destroyed`。

## 示例

```js
/** @param {WebContents} contents */
async function titleOf(contents) {
  const html = '<!doctype html><title>甲</title><body>甲';
  await contents.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
  console.log(contents.getTitle());
}
```

**结果**：控制台输出 `甲`。

## 对应的 Android API

`WebView.getTitle()`。Java 没有标题时返回 `null`，这里是 `''`。写法照 Electron 的 `contents.getTitle()`。

## 参见

- [`page-title-updated`](page-title-updated-event.md)
