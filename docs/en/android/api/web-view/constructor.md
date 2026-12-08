---
type: reference
native: "android.webkit.WebView#WebView(Context)"
---

# `WebView()` constructor

The **`WebView()`** constructor creates a free [`WebView`](../web-view.md) and the web page inside it, [`webContents`](webcontents.md). The new web page is blank; after the view is put in an activity, call [`loadURL()`](../web-contents/loadurl.md) or [`loadFile()`](../web-contents/loadfile.md) to give it content.

## Syntax

```
new WebView()
new WebView({ webPreferences })
```

### Parameters

**`options`**

An object, optional. Passing `null` or `undefined` is the same as omitting it.

**`options.webPreferences`**

An object, optional. Passing `null` is the same as omitting it. The three members below can only be specified here and cannot be changed after creation. A member whose value is `undefined` counts as not written.

**`options.webPreferences.partition`**

A string: which [storage partition](../web-view.md#storage-partitions) the web page's data uses.

| Written as | Where the data is stored |
| --- | --- |
| Omitted, `''`, or `'persist:'` | The default set, shared by all web pages that omit `partition` |
| `'persist:name'` | The set for that name, shared by web pages written with the same name |

**`options.webPreferences.preload`**

A string: the path of the [preload script](../web-view.md#preload-scripts). A relative path is counted from the project's `assets/`: for example `'web/preload.js'` is `assets/web/preload.js` in the project; a path starting with `/` is an absolute path on the phone, such as a file the app itself wrote under [`application.fileSystem.files`](../file-system/files.md). If omitted there is no preload script, and the web page has no message channel.

The script is read and its syntax checked at the moment of creation, so the constructor throws on the spot if the file can't be read or has a syntax error.

**`options.webPreferences.javascript`**

A boolean, converted by truthiness; `true` when not written.

| Value | Effect |
| --- | --- |
| `true` | The web page's own scripts run as usual |
| `false` | The web page's own scripts don't run. For example, when a `<script>` in the web page changes `document.title`, the title stays what `<title>` says |

### Return value

A new `WebView`. It is [free](../native-classes.md#a-view-is-created-free): `activity` and `parent` are `null`, and `webContents` already exists.

### Exceptions

**`TypeError`**

- `preload` is an empty string: `preload: the path is empty`.
- The file `preload` points to can't be read: `preload: cannot read web/no-such.js as UTF-8 text`, with the path being the one passed in.

**`SyntaxError`**

The preload script has a syntax error: `preload <path>: ` followed by the specific syntax error.

**`DOMException`**

`name` is `NotSupportedError`:

- `partition` is a name without `persist:`: `WebView: in-memory partitions are not supported on Android; use 'persist:<name>'`.
- `partition` is written as a name, and the Android System WebView on the phone is too old: `WebView: partitions need a newer Android System WebView (MULTI_PROFILE)`.
- `preload` is written, and the Android System WebView on the phone is too old: `WebView: webPreferences.preload needs a newer Android System WebView (DOCUMENT_START_SCRIPT and WEB_MESSAGE_LISTENER)`.

Android System WebView is the system component on the phone that displays web pages; see [The WebView version on the phone](../web-view.md#the-webview-version-on-the-phone).

Exceptions thrown while the preload script runs are not reported here; see the [`preload-error`](../web-contents/preload-error-event.md) event.

## Description

`WebView` is the only view that takes arguments in `new`: the storage partition, the preload script, and whether the web page's scripts run must be decided before the web page does anything, and cannot be changed afterward.

A JS class can extend `WebView`: after `class MyWeb extends WebView {}`, `new MyWeb()` gives a `WebView` that carries a `webContents`.

## Examples

### A web page in the default partition

```js
const web = new WebView();
web.layout = { width: 'matchParent', height: 400 };
console.log(web.activity === null, web.webContents.getURL() === '');
```

**Result**: The console prints `true true`: it hasn't been put in an activity yet, and nothing has been loaded. After it is put in an activity you get a web area as wide as its parent view and 400 dp tall, which has content only after something is loaded.

### Specifying a partition and a preload script

```js
const web = new WebView({
  webPreferences: { partition: 'persist:shop', preload: 'web/preload.js' },
});
```

**Effect**: When the project has `assets/web/preload.js`, the web page's cookies and `localStorage` are stored in the `persist:shop` set, separate from other partitions; each time a web page loads, this preload script runs first.

### Writing the partition name wrong

```js
try {
  new WebView({ webPreferences: { partition: 'guest' } });
} catch (err) {
  console.log(err.name);
}
```

**Result**: The console prints `NotSupportedError`. The partition name has to be written as `'persist:guest'`.

### Showing the content without running the web page's scripts

```js
const web = new WebView({ webPreferences: { javascript: false } });
```

**Effect**: After it is put in an activity and loads, none of the web page's `<script>` elements run, and the web page shows only what the HTML and style sheets produce.

## Corresponding Android API

`new WebView(context)`. In JS you don't pass a `Context`; the web page is created on whichever activity the view is put in. `javascript` corresponds to `WebSettings.setJavaScriptEnabled()`, which the runtime turns on when it isn't written; `localStorage` is always on (`setDomStorageEnabled(true)`). `partition` corresponds to `WebViewCompat.setProfile()` in AndroidX `webkit`; `preload` corresponds to `WebViewCompat.addDocumentStartJavaScript()` plus `WebViewCompat.addWebMessageListener()`.

## See also

- [Storage partitions](../web-view.md#storage-partitions)
- [Preload scripts](../web-view.md#preload-scripts)
- [`session.fromPartition()`](../session/frompartition.md): get the same partition by its name and read and write its cookies
