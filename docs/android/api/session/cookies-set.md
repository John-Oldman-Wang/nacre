---
type: reference
native: "android.webkit.CookieManager#setCookie"
---

# `Session`：`cookies.set()` 方法

**`cookies.set()`** 方法往这个分区里写一条 cookie。同名、同域名、同路径的那一条被盖掉。

## 语法

```
cookies.set(details)
```

### 参数

**`details`**

一个对象：

| 键 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- |
| `url` | 是 | | 这条 cookie 属于哪个地址，必须是 `http` 或 `https`。没给 `domain` 时，它只属于这个地址的主机 |
| `name` | 否 | `''` | 名字 |
| `value` | 否 | `''` | 值 |
| `domain` | 否 | | 给了就属于这个域名和它所有的子域名，读出来开头带 `.`（写 `'example.com'` 读出 `'.example.com'`） |
| `path` | 否 | `'/'` | 只发给这个路径和它下面的地址。空串当作 `'/'` |
| `secure` | 否 | `false` | `true`：只在 `https` 的请求里发 |
| `httpOnly` | 否 | `false` | `true`：网页里的脚本读 `document.cookie` 看不到它 |
| `expirationDate` | 否 | | 过期时间，从 1970 年起的秒数，按 `Number()` 转换。不给就是没有过期时间的 cookie |
| `sameSite` | 否 | | `'unspecified'`、`'no_restriction'`、`'lax'`、`'strict'`。前两个都是不写这个属性，读出来是 `'no_restriction'` |

字符串按 `String()` 转换，布尔值按真假值转换。值是 `undefined` 的键当作没给。

### 返回值

一个 `Promise`，写完之后兑现成 `undefined`。

### 异常

不当场抛，都是 `Promise` 被拒绝：

**`TypeError`**

- `details` 是 `null`、不是对象或者没传：`cookies.set needs a details object, got null`，最后是传进来的值。
- `url` 没给或者不是合法的地址：`cookies.set: the url is invalid`。
- `url` 不是 `http` 或 `https`：`cookies.set: the url must be http or https`。
- `expirationDate` 转换后不是有限数：`expirationDate must be a finite number, got "abc"`，最后是传进来的值。
- `sameSite` 不是那四个之一：`sameSite has no value "none"; expected one of: unspecified / no_restriction / lax / strict`，引号里是传进来的值。
- 系统不收这条 cookie（比如给 `http` 地址写 `secure: true`）：`cookies.set: these details do not make a valid cookie`。

出错的这几种都什么也没写进去。

## 说明

**一条已经过期的 cookie 等于删除。** `expirationDate` 是过去的时间时，同名、同域名、同路径的那条被盖掉，然后马上过期，读不到了。

**系统不收的 cookie。** 有的组合系统不收，比如给 `http` 的地址写 `secure` 的 cookie；这时 `Promise` 拒绝成 `TypeError`。

## 示例

```js
const cookies = session.defaultSession.cookies;
await cookies.set({
  url: 'https://example.com/',
  name: 'token',
  value: 'abc123',
  domain: 'example.com',
  secure: true,
  httpOnly: true,
  sameSite: 'lax',
  expirationDate: Math.floor(Date.now() / 1000) + 30 * 24 * 3600,
});
const [token] = await cookies.get({ url: 'https://shop.example.com/', name: 'token' });
console.log(token.domain, token.hostOnly, token.secure, token.httpOnly, token.sameSite, token.session);
```

**结果**：控制台输出 `.example.com false true true lax false`。这条 cookie 30 天后过期，`example.com` 和它的子域名的 `https` 请求都带着它，网页里的脚本读不到。

## 对应的 Android API

`CookieManager.setCookie(url, value, callback)`，写完 `CookieManager.flush()`。`details` 被拼成 `Set-Cookie` 的写法交给它。写法照 Electron 的 `cookies.set()`。

## 参见

- [`cookies.get()`](cookies-get.md)
- [`cookies.remove()`](cookies-remove.md)
- [打开网页之前写好登录状态](../../guides/web-login.md#打开网页之前写好登录状态)
