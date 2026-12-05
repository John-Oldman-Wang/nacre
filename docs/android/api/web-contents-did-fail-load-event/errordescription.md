---
type: reference
native: "android.webkit.WebResourceError#getDescription"
---

# `WebContentsDidFailLoadEvent`：`errorDescription` 属性

**`errorDescription`** 属性是系统对这次失败的说明。

## 值

字符串，系统写的说明。

- 只读。给它赋值抛 `TypeError`。
- 文字由系统定，换一个 Android System WebView 版本可能不一样。只用来打日志，判断是哪种错误用 [`errorCode`](errorcode.md)。
- 用 [`new`](constructor.md) 创建时没给，是 `''`。

## 示例

```js
/** @param {WebContents} contents */
function logFailures(contents) {
  contents.addEventListener('did-fail-load', (e) => {
    console.error('加载失败', e.errorCode, e.errorDescription, e.validatedURL);
  });
}
```

**效果**：网页加载失败时，控制台输出错误码、系统的说明和失败的地址。

## 对应的 Android API

`WebResourceError.getDescription()`。

## 参见

- [`WebContentsDidFailLoadEvent`](../web-contents-did-fail-load-event.md)
- [`errorCode`](errorcode.md)
