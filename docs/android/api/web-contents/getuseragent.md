---
type: reference
native: "android.webkit.WebSettings#getUserAgentString"
---

# `WebContents`：`getUserAgent()` 方法

**`getUserAgent()`** 方法返回这张网页用的 User-Agent。

## 语法

```
getUserAgent()
```

### 参数

无。

### 返回值

字符串。

- 用 [`setUserAgent()`](setuseragent.md) 设过的，是设的那个，原样读回。
- 没设过、或者设了空串，是系统的 User-Agent。它里面有 `Android`，具体内容随手机的系统和 Android System WebView 的版本变。Android System WebView 是手机上负责显示网页的系统组件，见[手机上的 WebView 版本](../web-view.md#手机上的-webview-版本)。

视图自由时也能读，结果一样。

### 异常

**`DOMException`**

网页已经销毁：`name` 是 `InvalidStateError`，`Failed to execute 'getUserAgent' on 'WebContents': the web contents is destroyed`。

## 示例

```js
const web = new WebView();
const contents = web.webContents;
const system = contents.getUserAgent();
contents.setUserAgent('MyApp/2.0');
console.log(system.includes('Android'), contents.getUserAgent());
contents.setUserAgent('');
console.log(contents.getUserAgent() === system);
```

**结果**：控制台先输出 `true MyApp/2.0`，再输出 `true`。

## 对应的 Android API

设过的是 `WebSettings.getUserAgentString()`；没设过的是 `WebSettings.getDefaultUserAgent(Context)`。名字照 Electron 的 `contents.getUserAgent()`。

## 参见

- [`setUserAgent()`](setuseragent.md)
