---
type: reference
---

# `WebContentsPreloadErrorEvent`：`preloadPath` 属性

**`preloadPath`** 属性是出错的预加载脚本的路径。

## 值

字符串，就是建 `WebView` 时 `webPreferences.preload` 写的那个路径，原样给，不补全。

- 只读。给它赋值抛 `TypeError`。
- 写的是 `'web/preload.js'`，它就是 `'web/preload.js'`；写的是绝对路径，它就是那个绝对路径。
- 用 [`new`](constructor.md) 创建时没给，是 `''`。

## 示例

```js
const web = new WebView({ webPreferences: { preload: 'web/preload.js' } });
web.webContents.addEventListener('preload-error', (e) => {
  console.error('预加载脚本出错', e.preloadPath, e.error.message);
});
```

**效果**：项目里的 `assets/web/preload.js` 执行时抛了异常，控制台输出 `预加载脚本出错 web/preload.js` 和异常的说明。

## 对应的 Android API

没有对应的 Android API。

## 参见

- [`WebContentsPreloadErrorEvent`](../web-contents-preload-error-event.md)
- [`WebView()` 构造函数](../web-view/constructor.md)：`webPreferences.preload`
