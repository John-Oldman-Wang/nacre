---
type: reference
native: "android.webkit.WebResourceRequest#getUrl"
---

# `WebContentsWillNavigateEvent`: `url` property

The **`url`** property is the address the web page is going to.

## Value

A string, the full address.

- Read-only. Assigning to it throws `TypeError`.
- It is as the system gives it: a relative address has already been completed. For example, when a script in a local web page runs `location.href = "next.html"`, it is `file:///android_asset/app/web/next.html`.
- When a `GET` form is submitted, it carries the form's values; links using `tel:` or a custom scheme (such as `myapp://`) are given as is.
- It comes from the web page, so it is untrusted input. Check it before acting on it, and when comparing, parse it with [`URL`](../../../api/url.md) and compare the host name, rather than comparing only a piece of text at the start.
- When the event is created with [`new`](constructor.md) without it, it is `''`.

## Examples

```js
/** @param {WebContents} contents */
function stayOnHost(contents) {
  contents.addEventListener('will-navigate', (e) => {
    const target = new URL(e.url);
    if (target.protocol !== 'https:' || target.hostname !== 'my.app') e.preventDefault();
  });
}
```

**Effect**: the web page can only navigate to addresses under `https://my.app`; other navigations are blocked and the web page stays where it is.

## Corresponding Android API

`WebResourceRequest.getUrl()`, on the request that `WebViewClient.shouldOverrideUrlLoading()` receives.

## See also

- [`WebContentsWillNavigateEvent`](../web-contents-will-navigate-event.md)
- [`will-navigate`](../web-contents/will-navigate-event.md)
- [Allowing the page to navigate only within your own domain](../../guides/web-pages.md#only-letting-the-page-go-to-your-own-domain)
