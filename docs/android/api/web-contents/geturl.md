---
type: reference
native: "android.webkit.WebView#getUrl"
---

# `WebContents`：`getURL()` 方法

**`getURL()`** 方法返回当前网页的地址。

## 语法

```
getURL()
```

### 参数

无。

### 返回值

字符串。

- 加载完之后是加载的那个地址。`data:` 地址原样返回；[`loadFile()`](loadfile.md) 加载的项目文件是 `file:///android_asset/app/` 开头的地址。
- 只改了 `#` 后面的部分时，带着新的 `#`。
- 加载失败时还是原来那一页的地址。
- 视图自由时、还没加载过时是 `''`。

### 异常

**`DOMException`**

网页已经销毁：`name` 是 `InvalidStateError`，`Failed to execute 'getURL' on 'WebContents': the web contents is destroyed`。

## 示例

```js
/** @param {WebContents} contents */
async function where(contents) {
  await contents.loadFile('web/help.html');
  console.log(contents.getURL());
}
```

**结果**：项目里有 `assets/web/help.html` 时，控制台输出 `file:///android_asset/app/web/help.html`。

```js
const web = new WebView();
console.log(web.webContents.getURL() === '');
```

**结果**：控制台输出 `true`：视图还没放进页面。

## 对应的 Android API

`WebView.getUrl()`。Java 没有地址时返回 `null`，这里是 `''`。写法照 Electron 的 `contents.getURL()`。

## 参见

- [`did-navigate`](did-navigate-event.md)：地址变了的时候派发
- [`getTitle()`](gettitle.md)
