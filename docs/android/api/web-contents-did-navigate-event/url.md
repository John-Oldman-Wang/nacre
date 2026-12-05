---
type: reference
native: "android.webkit.WebViewClient#onPageStarted"
---

# `WebContentsDidNavigateEvent`：`url` 属性

**`url`** 属性是网页换成的那个新文档的地址。

## 值

字符串，完整的地址。

- 只读。给它赋值抛 `TypeError`。
- 用 [`new`](constructor.md) 创建时没给，是 `''`。

## 示例

```js
/** @param {WebContents} contents */
function rememberLastPage(contents) {
  contents.addEventListener('did-navigate', (e) => {
    application.storage.set('lastPage', e.url);
  });
}
```

**效果**：网页每换一个文档，把地址存进本地存储，下次打开 App 可以从这里接着加载。

## 对应的 Android API

`WebViewClient.onPageStarted(WebView, String, Bitmap)` 的第二个参数。

## 参见

- [`WebContentsDidNavigateEvent`](../web-contents-did-navigate-event.md)
- [`did-navigate`](../web-contents/did-navigate-event.md)
