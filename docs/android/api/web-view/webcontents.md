---
type: reference
---

# `WebView`：`webContents` 属性

**`webContents`** 只读属性是这个视图里的那张网页，一个 [`WebContents`](../web-contents.md)。

## 值

[`WebContents`](../web-contents.md)。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 每次读是同一个对象，和 `WebView` 一起创建，视图自由时也读得到。
- 视图自由时，它的加载、执行脚本这类动作抛 `InvalidStateError`，见[放进页面之后才有网页](../web-view.md#放进页面之后才有网页)。
- 网页销毁之后（调了 [`close()`](../web-contents/close.md)，或者页面销毁了），读到的还是同一个对象，它的 [`isDestroyed()`](../web-contents/isdestroyed.md) 是 `true`。

## 示例

```js
const web = new WebView();
const contents = web.webContents;
console.log(contents === web.webContents, contents instanceof WebContents);
```

**结果**：控制台输出 `true true`。

```js
const web = new WebView();
web.webContents.addEventListener('page-title-updated', (e) => {
  console.log('标题', e.title);
});
```

**效果**：视图自由时就能加监听器。放进页面、加载之后，网页的标题每变一次，控制台输出一次。

## 对应的 Android API

Java 里加载、导航、回调都在 `android.webkit.WebView` 自己身上。JS 里视图是 `WebView`，网页的操作和事件在 `webContents` 上，写法照 Electron 的 `view.webContents`。

## 参见

- [`WebContents`](../web-contents.md)
- [显示网页](../../guides/web-pages.md)
