---
type: reference
native: "android.webkit.WebSettings#getUserAgentString"
---

# `WebContents`: `getUserAgent()` method

The **`getUserAgent()`** method returns the User-Agent this web page uses.

## Syntax

```
getUserAgent()
```

### Parameters

None.

### Return value

A string.

- When one was set with [`setUserAgent()`](setuseragent.md), it is the one set, read back as is.
- When none was set, or an empty string was set, it is the system's User-Agent. It contains `Android`, and its exact content changes with the phone's system and the version of Android System WebView. Android System WebView is the system component on the phone that displays web pages; see [The WebView version on the phone](../web-view.md#the-webview-version-on-the-phone).

It can be read while the view is free too, with the same result.

### Exceptions

**`DOMException`**

The web page is already destroyed: `name` is `InvalidStateError`, `Failed to execute 'getUserAgent' on 'WebContents': the web contents is destroyed`.

## Examples

```js
const web = new WebView();
const contents = web.webContents;
const system = contents.getUserAgent();
contents.setUserAgent('MyApp/2.0');
console.log(system.includes('Android'), contents.getUserAgent());
contents.setUserAgent('');
console.log(contents.getUserAgent() === system);
```

**Result**: The console first prints `true MyApp/2.0`, then `true`.

## Corresponding Android API

When one was set, `WebSettings.getUserAgentString()`; when none was set, `WebSettings.getDefaultUserAgent(Context)`. The name follows Electron's `contents.getUserAgent()`.

## See also

- [`setUserAgent()`](setuseragent.md)
