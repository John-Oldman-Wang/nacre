---
type: reference
native: "android.webkit.WebView#loadUrl"
---

# `WebContents`：`loadFile()` 方法

**`loadFile()`** 方法让网页加载一个本地的网页文件：项目 `assets/` 下打包进 App 的，或者 App 自己写在手机上的。返回的 `Promise` 在加载完时兑现。

## 语法

```
loadFile(filePath)
loadFile(filePath, { query, search, hash })
```

### 参数

**`filePath`**

文件的路径，字符串。

- 相对路径从项目的 `assets/` 算起：`'web/help.html'` 是项目里的 `assets/web/help.html`，加载后的地址是 `file:///android_asset/app/web/help.html`。
- `/` 开头的是手机上的绝对路径，比如 App 写在 [`application.fileSystem.files`](../file-system/files.md) 下的文件，加载后的地址是 `file://` 加上这个路径。

**`options`**

对象，可以不传。传 `null` 或 `undefined` 和不传相同。成员的值是 `undefined` 等于没写。

**`options.query`**

对象，地址里 `?` 后面的部分，写成键值对：`{ topic: 'fees' }` 得到 `?topic=fees`。

**`options.search`**

字符串，地址里 `?` 后面的部分，直接写：`'topic=fees'` 或 `'?topic=fees'`。和 `query` 都给时用 `search`。

**`options.hash`**

字符串，地址里 `#` 后面的部分：`'refund'` 或 `'#refund'`。

### 返回值

`Promise<void>`，和 [`loadURL()`](loadurl.md) 的一样：加载完兑现；文件不存在时以 `DOMException` 拒绝，`name` 是 `'NetworkError'`；被停掉、被取代、被销毁或页面关闭时以 `AbortError` 拒绝。和现在的地址只差 `#` 后面的部分时，地址换好就兑现，网页不重新加载。

### 异常

**`DOMException`**

`name` 是 `InvalidStateError`，当场抛，不返回 `Promise`：

- `WebView` 还没放进页面：`Failed to execute 'loadFile': the view is not attached to an activity`。
- 网页已经销毁：`Failed to execute 'loadFile' on 'WebContents': the web contents is destroyed`。
- 网页的进程没了：`Failed to execute 'loadFile' on 'WebContents': the web page's process is gone; create a new WebView`。

## 说明

网页用相对路径引用的文件照常加载：旁边的样式表、子目录里的脚本、上一级目录里的图片都加载得出来。地址里的 `?` 和 `#` 网页里读得到。

## 示例

### 加载打包进 App 的网页

```js
/** @param {WebContents} contents */
async function openHelp(contents) {
  await contents.loadFile('web/help.html', { query: { topic: 'fees' }, hash: 'refund' });
  console.log(contents.getURL());
}
```

**结果**：项目里有 `assets/web/help.html` 时，网页显示出来，不用联网。控制台输出 `file:///android_asset/app/web/help.html?topic=fees#refund`。

### 加载 App 自己写的网页

```js
/** @param {WebContents} contents */
async function openNotice(contents) {
  const path = application.fileSystem.files + '/notice.html';
  await application.fileSystem.writeText(path, '<!doctype html><title>公告</title><h3>公告</h3>');
  await contents.loadFile(path);
  console.log(contents.getTitle());
}
```

**结果**：网页显示「公告」，控制台输出 `公告`。

## 对应的 Android API

`WebView.loadUrl("file:///android_asset/…")` 或 `loadUrl("file://" + path)`。`options` 照 Electron 的 `loadFile(filePath, { query, search, hash })`。运行时打开了 `WebSettings.setAllowFileAccess(true)`，绝对路径的文件才加载得出来。

## 参见

- [`loadURL()`](loadurl.md)
- [加载打包进 App 的网页](../../guides/web-pages.md#加载打包进-app-的网页)
- [`FileSystem`](../file-system.md)：App 自己写文件
