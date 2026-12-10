---
type: reference
native: UIPasteboard.URL
---

# `UIPasteboard`：`URL` 属性

**`URL`** 属性是剪贴板里的第一个网址。读它取出内容，写它替换内容。

## 值

读出来是字符串或 `null`；写的时候收字符串、[`URL`](../url.md) 对象或 `null`。

- 可读，可写。
- 读：第一个网址的完整写法，比如 `'https://example.com/a?b=1'`。剪贴板里没有网址时是 `null`。
- 写一个网址：替换剪贴板里原有的全部内容，放成一条。写的字符串先按 `new URL()` 解析，存进去的是解析后的 `href`，所以读回来的是 `new URL(写的值).href`，可能和写的不完全一样。
- 写 `null` 或 `undefined`：清空剪贴板。
- 用 [`items`](items.md) 把 `URL` 对象写在第一条的 `'public.url'` 类型下时，这里也读得到；写在后面的条目里时，读 [`URLs`](urls.md)。

> **注意**：内容来自别的 App 时，读 `URL` 会弹出系统提示，用户回应之前这一行不返回。见[读取时的系统提示](../ui-pasteboard.md#读取时的系统提示)。只想知道有没有网址，读 [`hasURLs`](hasurls.md)。

### 写错时

写的字符串不是完整的网址（没有协议，或者解析不了）抛 `TypeError`，剪贴板不变：`URL: "not a url" is not a valid absolute URL`。不是字符串也不是 `URL` 对象的值先按 `String()` 转换再解析。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.URL = new URL('https://example.com/b');
console.log(scratch.URL, scratch.hasURLs);
UIPasteboard.removePasteboardWithName(scratch.name);
```

**结果**：输出 `https://example.com/b true`。

## 对应的 iOS API

`UIPasteboard.URL`。ObjC 里是 `NSURL`，这里读出来是字符串，写的时候收字符串和 `URL` 对象。

## 参见

- [`URLs`](urls.md)：全部的网址
- [`detectPatternsForPatterns()`](detectpatternsforpatterns.md)：不取内容，只问文字像不像网址
