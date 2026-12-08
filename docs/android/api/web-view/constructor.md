---
type: reference
native: "android.webkit.WebView#WebView(Context)"
---

# `WebView()` 构造函数

**`WebView()`** 构造函数创建一个自由的 [`WebView`](../web-view.md)，以及它里面的那张网页 [`webContents`](webcontents.md)。新建的网页是空白的，放进页面之后调 [`loadURL()`](../web-contents/loadurl.md) 或 [`loadFile()`](../web-contents/loadfile.md) 才有内容。

## 语法

```
new WebView()
new WebView({ webPreferences })
```

### 参数

**`options`**

对象，可以不传。传 `null` 或 `undefined` 和不传相同。

**`options.webPreferences`**

对象，可以不传。传 `null` 和不传相同。下面三个成员都只能在这里指定，创建之后不能改。成员的值是 `undefined` 等于没写。

**`options.webPreferences.partition`**

字符串，网页的数据用哪个[存储分区](../web-view.md#存储分区)。

| 写法 | 数据存在哪 |
| --- | --- |
| 不写、`''` 或者 `'persist:'` | 默认的那一份，所有不写 `partition` 的网页共用 |
| `'persist:名字'` | 名字对应的那一份，写了同一个名字的网页共用 |

**`options.webPreferences.preload`**

字符串，[预加载脚本](../web-view.md#预加载脚本)的路径。相对路径从项目的 `assets/` 算起，比如 `'web/preload.js'` 是项目里的 `assets/web/preload.js`；`/` 开头的是手机上的绝对路径，比如 App 自己写在 [`application.fileSystem.files`](../file-system/files.md) 下的文件。不写就没有预加载脚本，网页里没有消息通道。

脚本在创建的这一刻就被读出来并检查语法，所以文件读不到、有语法错时，构造函数当场抛。

**`options.webPreferences.javascript`**

布尔值，按真假值转换，不写是 `true`。

| 取值 | 效果 |
| --- | --- |
| `true` | 网页自己的脚本照常执行 |
| `false` | 网页自己的脚本不执行。比如网页的 `<script>` 改 `document.title`，标题还是 `<title>` 里写的 |

### 返回值

一个新的 `WebView`。它是[自由](../native-classes.md#视图建出来是自由的)的：`activity` 和 `parent` 是 `null`，`webContents` 已经有了。

### 异常

**`TypeError`**

- `preload` 是空串：`preload: the path is empty`。
- `preload` 指向的文件读不到：`preload: cannot read web/no-such.js as UTF-8 text`，路径是传进来的那个。

**`SyntaxError`**

预加载脚本有语法错：`preload <路径>: ` 后面接具体的语法错误。

**`DOMException`**

`name` 是 `NotSupportedError`：

- `partition` 是不带 `persist:` 的名字：`WebView: in-memory partitions are not supported on Android; use 'persist:<name>'`。
- `partition` 写了名字，手机上的 Android System WebView 版本太旧：`WebView: partitions need a newer Android System WebView (MULTI_PROFILE)`。
- 写了 `preload`，手机上的 Android System WebView 版本太旧：`WebView: webPreferences.preload needs a newer Android System WebView (DOCUMENT_START_SCRIPT and WEB_MESSAGE_LISTENER)`。

Android System WebView 是手机上负责显示网页的系统组件，见[手机上的 WebView 版本](../web-view.md#手机上的-webview-版本)。

预加载脚本执行时抛的异常不在这里报，见 [`preload-error`](../web-contents/preload-error-event.md) 事件。

## 说明

`WebView` 是唯一在 `new` 时收参数的视图：存储分区、预加载脚本和网页的脚本执不执行，要在网页做任何事之前定下，之后不能改。

JS 的类可以继承 `WebView`：`class MyWeb extends WebView {}` 之后 `new MyWeb()` 得到一个带着 `webContents` 的 `WebView`。

## 示例

### 默认分区的网页

```js
const web = new WebView();
web.layout = { width: 'matchParent', height: 400 };
console.log(web.activity === null, web.webContents.getURL() === '');
```

**结果**：控制台输出 `true true`：还没放进页面，也还没加载。放进页面后得到一个和父视图一样宽、400 dp 高的网页区域，加载之后才有内容。

### 指定分区和预加载脚本

```js
const web = new WebView({
  webPreferences: { partition: 'persist:shop', preload: 'web/preload.js' },
});
```

**效果**：项目里有 `assets/web/preload.js` 时，网页的 cookie 和 `localStorage` 存在 `persist:shop` 那一份里，和别的分区隔开；每张网页加载时先执行这个预加载脚本。

### 写错分区名

```js
try {
  new WebView({ webPreferences: { partition: 'guest' } });
} catch (err) {
  console.log(err.name);
}
```

**结果**：控制台输出 `NotSupportedError`。分区名要写成 `'persist:guest'`。

### 只显示内容，不执行网页的脚本

```js
const web = new WebView({ webPreferences: { javascript: false } });
```

**效果**：放进页面、加载之后，网页里的 `<script>` 都不执行，网页只显示 HTML 和样式表写出来的内容。

## 对应的 Android API

`new WebView(context)`。JS 里不传 `Context`，放进哪个页面就在哪个页面上建出网页。`javascript` 对应 `WebSettings.setJavaScriptEnabled()`，不写时运行时把它打开；`localStorage` 总是打开的（`setDomStorageEnabled(true)`）。`partition` 对应 AndroidX `webkit` 的 `WebViewCompat.setProfile()`；`preload` 对应 `WebViewCompat.addDocumentStartJavaScript()` 加 `WebViewCompat.addWebMessageListener()`。

## 参见

- [存储分区](../web-view.md#存储分区)
- [预加载脚本](../web-view.md#预加载脚本)
- [`session.fromPartition()`](../session/frompartition.md)：按分区名拿到同一个分区，读写它的 cookie
