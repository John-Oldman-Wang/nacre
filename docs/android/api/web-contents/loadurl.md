---
type: reference
native: "android.webkit.WebView#loadUrl"
---

# `WebContents`：`loadURL()` 方法

**`loadURL()`** 方法让网页加载一个地址。返回的 `Promise` 在加载完时兑现。

## 语法

```
loadURL(url)
```

### 参数

**`url`**

要加载的地址，字符串，必须带协议，比如 `https:`、`http:`、`file:`、`data:`。按 `String()` 转换。

要显示一段 HTML 字符串，把它写成 `data:` 地址：`'data:text/html;charset=utf-8,' + encodeURIComponent(html)`。

明文的 `http://` 地址只有 `nacre.config.json` 的 `cleartextDomains` 里列出的主机能加载，见[配置 App](../../guides/project-config.md)。

### 返回值

`Promise<void>`。

| 情况 | 结果 |
| --- | --- |
| 加载完 | 兑现，值是 `undefined`。兑现时这一次加载的事件都已经派发过了 |
| 和现在的地址只差 `#` 后面的部分（比如从 `page.html` 到 `page.html#part`） | 网页里的地址换好就兑现（这时 `location.hash` 已经是新的）。网页不重新加载，里面的变量和状态都还在，也不派发加载的事件 |
| 服务器返回 404、500 等 | 兑现。错误页照常加载完。状态码在 [`did-navigate`](did-navigate-event.md) 事件的 `httpResponseCode` 上 |
| 地址不是一个完整的地址（没带协议、空串） | 以 `TypeError` 拒绝：`loadURL: the url is invalid`。不发起加载 |
| 网页的主文档加载失败（域名解析不了、没有网络、连不上） | 以 `DOMException` 拒绝，`name` 是 `'NetworkError'` |
| 被 [`stop()`](stop.md) 停掉 | 以 `DOMException` 拒绝，`name` 是 `'AbortError'` |
| 被另一次加载取代（连着调两次 `loadURL()`） | 前一次以 `DOMException` 拒绝，`name` 是 `'AbortError'`；后一次照常兑现 |
| 加载中途被 [`close()`](close.md) 销毁 | 以 `DOMException` 拒绝，`name` 是 `'AbortError'` |
| 加载中途网页所在的页面关闭了 | 以 `DOMException` 拒绝，`name` 是 `'AbortError'` |
| 加载中途网页的进程没了 | 以 `DOMException` 拒绝，`name` 是 `'AbortError'`。**未在真机验证** |

`NetworkError` 的 `cause` 是一个 `Error`，带着系统给的原值：

- `cause.name`：`'WebResourceError'`。
- `cause.code`：系统的错误码，和 [`did-fail-load`](did-fail-load-event.md) 的 `errorCode` 是同一个数，比如域名解析不了是 `-2`。
- `cause.message`：系统给的说明，只适合打日志。

失败时同时派发 [`did-fail-load`](did-fail-load-event.md)，带的信息和拒绝的错误相同。

不接这个 `Promise`、只监听事件也可以：失败时不会多出一条未处理的拒绝。

### 异常

**`DOMException`**

`name` 是 `InvalidStateError`，当场抛，不返回 `Promise`：

- `WebView` 还没放进页面：`Failed to execute 'loadURL': the view is not attached to an activity`。
- 网页已经销毁：`Failed to execute 'loadURL' on 'WebContents': the web contents is destroyed`。
- 网页的进程没了：`Failed to execute 'loadURL' on 'WebContents': the web page's process is gone; create a new WebView`。

## 说明

加载过程中依次派发 `did-start-loading`、`did-navigate`、`did-finish-load`、`did-stop-loading`。[`isLoading()`](isloading.md) 从 `did-start-loading` 起是 `true`，调用之后系统还没开始加载的那一小段时间里还是 `false`。

App 调 `loadURL()` 发起的加载不派发 [`will-navigate`](will-navigate-event.md)。

加载失败时网页停在原来那一页，[`getURL()`](geturl.md) 还是原来的地址，不显示错误页。

## 示例

### 等加载完

```js
application.addEventListener('activitycreate', async (e) => {
  const web = new WebView();
  e.activity.contentView = web;
  await web.webContents.loadURL('https://example.com/');
  console.log('加载完', web.webContents.getURL());
});
```

**结果**：控制台输出 `加载完 https://example.com/`。

### 处理加载失败

```js
/** @param {WebContents} contents */
async function open(contents) {
  try {
    await contents.loadURL('https://no-such-host.invalid/');
  } catch (err) {
    const code = err.cause instanceof Error ? /** @type {any} */ (err.cause).code : null;
    console.log(err.name, code);
  }
}
```

**结果**

- 对一张放进了页面的网页调 `open()`，控制台输出 `NetworkError -2`。
- 网页停在原来那一页。
- 同时派发一次 `did-fail-load`，它的 `errorCode` 是 `-2`，`validatedURL` 是 `https://no-such-host.invalid/`。

### 显示一段 HTML

```js
/** @param {WebContents} contents */
async function showHTML(contents) {
  const html = '<!doctype html><meta name="viewport" content="width=device-width">' +
    '<title>协议</title><h3>用户协议</h3><p>……</p>';
  await contents.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
  console.log(contents.getTitle());
}
```

**结果**：网页显示这段 HTML，控制台输出 `协议`。

## 对应的 Android API

`WebView.loadUrl(String)`。Java 没有返回值，结果靠 `WebViewClient` 的回调得知；JS 里返回一个 `Promise`，回调变成 `webContents` 上的事件。

## 参见

- [`loadFile()`](loadfile.md)：加载本地的网页文件
- [`did-fail-load`](did-fail-load-event.md)：错误码
- [处理加载失败](../../guides/web-pages.md#处理加载失败)
