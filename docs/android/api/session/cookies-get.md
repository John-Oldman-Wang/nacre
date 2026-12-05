---
type: reference
native: "androidx.webkit.CookieManagerCompat#getCookieInfo"
---

# `Session`：`cookies.get()` 方法

**`cookies.get()`** 方法读这个分区里、发往某个地址的请求会带上的 cookie，可以再按名字、域名这些条件筛。

## 语法

```
cookies.get(filter)
```

### 参数

**`filter`**

一个对象：

| 键 | 必填 | 说明 |
| --- | --- | --- |
| `url` | 是 | `http` 或 `https` 的地址。读的是发往这个地址的请求会带上的那些：域名、路径对得上的，`http` 的地址读不到 `secure` 的 |
| `name` | 否 | 只要这个名字的 |
| `domain` | 否 | 只要属于这个域名或它的子域名的。开头的 `.` 有没有都一样 |
| `path` | 否 | 只要路径正好是这个的 |
| `secure` | 否 | `true` 只要 `secure` 的，`false` 只要不是的 |
| `session` | 否 | `true` 只要没有过期时间的，`false` 只要有的 |
| `httpOnly` | 否 | `true` 只要 `httpOnly` 的，`false` 只要不是的 |

字符串按 `String()` 转换，布尔值按真假值转换。值是 `undefined` 的键当作没给。

`url` 是必填的：系统只能按地址读，列不出一个分区里的全部 cookie。

### 返回值

一个 `Promise`，兑现成数组，每个元素是一条 cookie，字段见[一条 cookie 的字段](cookies.md#一条-cookie-的字段)。没有对得上的是空数组。

### 异常

不当场抛，都是 `Promise` 被拒绝：

**`DOMException`**

`name` 是 `NotSupportedError`：

- 没给 `url`、`url` 是空串、`filter` 是 `null` 或者没传：`cookies.get: Android reads cookies by url only; pass filter.url`。
- 手机上的 Android System WebView 版本太旧：`cookies.get: reading cookies needs a newer Android System WebView (GET_COOKIE_INFO)`。

**`TypeError`**

- `url` 不是合法的地址：`cookies.get: the url is invalid`。
- `url` 不是 `http` 或 `https`：`cookies.get: the url must be http or https`。

## 示例

```js
const cookies = session.defaultSession.cookies;
const expiry = Math.floor(Date.now() / 1000) + 3600;
await cookies.set({ url: 'https://a.example.com/', name: 'host', value: '1' });
await cookies.set({ url: 'https://a.example.com/', name: 'site', value: '2', domain: 'example.com', expirationDate: expiry });

/** @param {Cookie[]} list */
const names = (list) => list.map((c) => c.name + '@' + c.domain).sort().join(' ');
console.log(names(await cookies.get({ url: 'https://a.example.com/' })));
console.log(names(await cookies.get({ url: 'https://b.example.com/' })));
console.log(names(await cookies.get({ url: 'https://a.example.com/', session: false })));
```

**结果**：输出三行：

```
host@a.example.com site@.example.com
site@.example.com
site@.example.com
```

`host` 只属于 `a.example.com` 这一个主机，`b.example.com` 读不到；`site` 写的时候给了 `domain`，属于 `.example.com` 和它所有的子域名；只有 `site` 有过期时间。

## 对应的 Android API

AndroidX `webkit` 的 `CookieManagerCompat.getCookieInfo(cookieManager, url)`，要手机上的 WebView 支持 `WebViewFeature.GET_COOKIE_INFO`。它给的每一条是 `Set-Cookie` 的写法，运行时拆成上面那些字段，`url` 以外的条件在读出来之后筛。写法照 Electron 的 `cookies.get()`。

## 参见

- [`cookies.set()`](cookies-set.md)
- [`cookies`](cookies.md)
- [读网页登录之后的 cookie](../../guides/web-login.md#读网页登录之后的-cookie)
