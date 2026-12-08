---
type: reference
native: "android.webkit.WebSettings#setUserAgentString"
---

# `WebContents`: `setUserAgent()` method

The **`setUserAgent()`** method sets the User-Agent this web page uses: the `User-Agent` request header of the requests the web page sends, and the `navigator.userAgent` read in the web page.

## Syntax

```
setUserAgent(userAgent)
```

### Parameters

**`userAgent`**

A string, converted with `String()`; `null` and `undefined` give an empty string. An empty string means no longer using your own, and going back to the system's User-Agent.

### Return value

None (`undefined`).

### Exceptions

**`TypeError`**

No argument is passed: `Failed to execute 'setUserAgent' on 'WebContents': 1 argument required, but only 0 present.`

**`DOMException`**

The web page is already destroyed: `name` is `InvalidStateError`, `Failed to execute 'setUserAgent' on 'WebContents': the web contents is destroyed`.

It doesn't throw while the view is free.

## Description

- It takes effect from the next load on: for web pages loaded after that, the request header and `navigator.userAgent` are both the one set.
- It can be set while the view is free too. The first load after the view is put in an activity uses it.
- [`getUserAgent()`](getuseragent.md) reads back the value set as is; after setting an empty string it reads back the system's.

## Examples

### Setting it right after creating, so the first load uses it

```js
application.addEventListener('activitycreate', async (e) => {
  const web = new WebView();
  web.webContents.setUserAgent('MyApp/2.0');
  e.activity.contentView = web;
  await web.webContents.loadURL('https://example.com/');
  console.log(await web.webContents.executeJavaScript('navigator.userAgent'));
});
```

**Result**: The request that loads `https://example.com/` carries `User-Agent: MyApp/2.0`, and the console prints `MyApp/2.0`.

### Adding the app's name after the system's User-Agent

```js
const web = new WebView();
const contents = web.webContents;
contents.setUserAgent(contents.getUserAgent() + ' MyApp/2.0');
console.log(contents.getUserAgent().endsWith(' MyApp/2.0'));
```

**Result**: The console prints `true`. From the request header, the server can tell both that it is a web page on Android and that it is this app.

## Corresponding Android API

`WebSettings.setUserAgentString(String)`, with the `WebSettings` from `webView.getSettings()`. Java passes `null` or an empty string to go back to the system's; here you pass an empty string. The name follows Electron's `contents.setUserAgent()`.

## See also

- [`getUserAgent()`](getuseragent.md)
