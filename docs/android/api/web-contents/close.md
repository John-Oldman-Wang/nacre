---
type: reference
native: "android.webkit.WebView#stopLoading"
---

# `WebContents`：`close()` 方法

**`close()`** 方法销毁这张网页：停掉加载，换成空白页，清掉后退和前进的记录。之后这张网页不能再用。

## 语法

```
close()
```

### 参数

无。

### 返回值

无（`undefined`）。

- 调用之后 [`isDestroyed()`](isdestroyed.md) 马上是 `true`。
- 之后派发一次 [`destroyed`](destroyed-event.md)，在 `close()` 返回之后的下一轮。
- 还没完成的 [`loadURL()`](loadurl.md)、[`loadFile()`](loadfile.md)、[`executeJavaScript()`](executejavascript.md)，`Promise` 以 `DOMException` 拒绝，`name` 是 `'AbortError'`。
- 除了 `isDestroyed()`、`isCrashed()`、`close()`，网页的方法都当场抛 `InvalidStateError`：`Failed to execute 'getURL' on 'WebContents': the web contents is destroyed`，引号里是方法名。
- `WebView` 本身还在视图树里原来的位置上，只是里面空了。
- 已经销毁时再调什么都不做，不再派发 `destroyed`。
- 视图自由时也能调。

销毁不能撤销，要再显示网页就新建一个 `WebView`。

### 异常

无。

## 示例

```js
/** @param {WebView} web */
function dispose(web) {
  const contents = web.webContents;
  contents.addEventListener('destroyed', () => console.log('销毁了'));
  contents.close();
  console.log(contents.isDestroyed());
  const parent = web.parent;
  if (parent instanceof ViewGroup) parent.removeView(web);
}
```

**结果**：控制台先输出 `true`，再输出 `销毁了`。网页从屏幕上消失，`web` 从它的父视图里拿掉。

## 对应的 Android API

Java 没有一个方法做这件事。运行时依次调 `WebView.stopLoading()`、`loadUrl("about:blank")`、`clearHistory()`。页面销毁时运行时把网页从树上拿下来、调 `WebView.destroy()`。写法照 Electron 的 `contents.close()`。

## 参见

- [`destroyed`](destroyed-event.md)
- [销毁之后](../web-contents.md#销毁之后)
