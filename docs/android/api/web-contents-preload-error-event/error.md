---
type: reference
---

# `WebContentsPreloadErrorEvent`：`error` 属性

**`error`** 属性是预加载脚本抛出的东西，在 App 这边重新建成的一个 `Error`。

## 值

一个 `Error`。

- 只读。给它赋值抛 `TypeError`。
- 它的 `message` 是网页那边把抛出的值转成字符串（`String(error)`）的结果。预加载脚本里 `throw new Error("坏了")` 时，`message` 是 `'Error: 坏了'`。
- 网页那边的错误类型、`stack` 和别的属性传不过来：它总是 `Error`，不是 `TypeError` 这类子类。
- 用 [`new`](constructor.md) 创建时必传，必须是 `Error`。

## 示例

```js
/** @param {WebContents} contents */
function reportPreload(contents) {
  contents.addEventListener('preload-error', (e) => {
    console.error(e.error.message);
  });
}
```

**效果**：预加载脚本里 `throw new Error("坏了")` 时，控制台输出 `Error: 坏了`。

## 对应的 Android API

没有对应的 Android API。

## 参见

- [`WebContentsPreloadErrorEvent`](../web-contents-preload-error-event.md)
- [预加载脚本](../web-view.md#预加载脚本)
