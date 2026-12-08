---
type: reference
native: "android.webkit.WebSettings#setUserAgentString"
---

# `WebContents`：`setUserAgent()` 方法

**`setUserAgent()`** 方法设这张网页用的 User-Agent：网页发出的请求里的 `User-Agent` 请求头，和网页里读到的 `navigator.userAgent`。

## 语法

```
setUserAgent(userAgent)
```

### 参数

**`userAgent`**

字符串，按 `String()` 转换；`null` 和 `undefined` 得到空串。空串表示不再用自己设的，回到系统的 User-Agent。

### 返回值

无（`undefined`）。

### 异常

**`TypeError`**

没传参数：`Failed to execute 'setUserAgent' on 'WebContents': 1 argument required, but only 0 present.`

**`DOMException`**

网页已经销毁：`name` 是 `InvalidStateError`，`Failed to execute 'setUserAgent' on 'WebContents': the web contents is destroyed`。

视图自由时不抛。

## 说明

- 从下一次加载起生效：之后加载的网页，请求头和 `navigator.userAgent` 都是设的这个。
- 视图自由时也能设。放进页面之后的第一次加载就用它。
- [`getUserAgent()`](getuseragent.md) 原样读回设的值；设了空串之后读回系统的。

## 示例

### 建好就设，第一次加载就用

```js
application.addEventListener('activitycreate', async (e) => {
  const web = new WebView();
  web.webContents.setUserAgent('MyApp/2.0');
  e.activity.contentView = web;
  await web.webContents.loadURL('https://example.com/');
  console.log(await web.webContents.executeJavaScript('navigator.userAgent'));
});
```

**结果**：加载 `https://example.com/` 的请求带着 `User-Agent: MyApp/2.0`，控制台输出 `MyApp/2.0`。

### 在系统的 User-Agent 后面加上 App 的名字

```js
const web = new WebView();
const contents = web.webContents;
contents.setUserAgent(contents.getUserAgent() + ' MyApp/2.0');
console.log(contents.getUserAgent().endsWith(' MyApp/2.0'));
```

**结果**：控制台输出 `true`。服务器从请求头里既能认出是 Android 上的网页，也能认出是这个 App。

## 对应的 Android API

`WebSettings.setUserAgentString(String)`，从 `webView.getSettings()` 拿到 `WebSettings`。Java 传 `null` 或空串回到系统的，这里传空串。名字照 Electron 的 `contents.setUserAgent()`。

## 参见

- [`getUserAgent()`](getuseragent.md)
