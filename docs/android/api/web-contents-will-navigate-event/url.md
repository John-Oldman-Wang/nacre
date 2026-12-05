---
type: reference
native: "android.webkit.WebResourceRequest#getUrl"
---

# `WebContentsWillNavigateEvent`：`url` 属性

**`url`** 属性是网页要去的地址。

## 值

字符串，完整的地址。

- 只读。给它赋值抛 `TypeError`。
- 是系统给的原样：相对地址已经补全，比如本地网页里的脚本执行 `location.href = "next.html"`，它是 `file:///android_asset/app/web/next.html`。
- 提交 `GET` 表单时带着表单的值；`tel:`、自定义协议（比如 `myapp://`）的链接原样给。
- 来自网页，属于不可信的输入。按它做事之前先检查，比较时用 [`URL`](../../../api/url.md) 解析之后比主机名，不要只比前缀里的一段文字。
- 用 [`new`](constructor.md) 创建时没给，是 `''`。

## 示例

```js
/** @param {WebContents} contents */
function stayOnHost(contents) {
  contents.addEventListener('will-navigate', (e) => {
    const target = new URL(e.url);
    if (target.protocol !== 'https:' || target.hostname !== 'my.app') e.preventDefault();
  });
}
```

**效果**：网页只能跳到 `https://my.app` 下面的地址，别的跳转被拦下，网页留在原地。

## 对应的 Android API

`WebResourceRequest.getUrl()`，`WebViewClient.shouldOverrideUrlLoading()` 收到的那个请求上。

## 参见

- [`WebContentsWillNavigateEvent`](../web-contents-will-navigate-event.md)
- [`will-navigate`](../web-contents/will-navigate-event.md)
- [只允许网页跳到自己的域名](../../guides/web-pages.md#只允许网页跳到自己的域名)
