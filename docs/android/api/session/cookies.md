---
type: reference
native: "androidx.webkit.Profile#getCookieManager"
---

# `Session`：`cookies` 属性

**`cookies`** 只读属性是这个分区的 cookie。它有 [`get()`](cookies-get.md)、[`set()`](cookies-set.md)、[`remove()`](cookies-remove.md) 三个方法，读、写、删这个分区里网页用的 cookie。

## 值

一个对象，有下面三个方法。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 同一个分区每次读是同一个对象。
- 三个方法都返回 `Promise`，出错时都是 `Promise` 被拒绝，不当场抛。

| 方法 | 说明 |
| --- | --- |
| [`cookies.get(filter)`](cookies-get.md) | 读发往某个地址的请求会带上的 cookie，可以再按名字、域名这些条件筛 |
| [`cookies.set(details)`](cookies-set.md) | 写一条。同名、同域名、同路径的那条被盖掉 |
| [`cookies.remove(url, name)`](cookies-remove.md) | 删掉这个地址下这个名字的 cookie |

它也是一个 [`EventTarget`](../../../api/event-target.md)，但不派发任何事件：网页自己写了 cookie、cookie 过期了，App 都不会收到通知。要知道现在有哪些，用 `get()` 再读一次，写法见[读网页登录之后的 cookie](../../guides/web-login.md#读网页登录之后的-cookie)。

## 一条 cookie 的字段

`get()` 读出来的每一条是一个普通对象，字段和顺序固定：

| 字段 | 类型 | 含义 |
| --- | --- | --- |
| `name` | 字符串 | 名字 |
| `value` | 字符串 | 值 |
| `domain` | 字符串 | 属于哪个域名。以 `.` 开头的也发给它的子域名，比如 `.example.com` 也发给 `a.example.com` |
| `hostOnly` | 布尔 | `true`：只发给 `domain` 这一个主机，不发给子域名 |
| `path` | 字符串 | 只发给这个路径和它下面的地址 |
| `secure` | 布尔 | `true`：只在 `https` 的请求里发 |
| `httpOnly` | 布尔 | `true`：网页里的脚本读 `document.cookie` 看不到它 |
| `session` | 布尔 | `true`：没有过期时间 |
| `expirationDate` | 数 | 过期时间，从 1970 年起的秒数。`session` 是 `true` 时没有这个字段 |
| `sameSite` | 字符串 | 跨站请求带不带它：`'no_restriction'`（带）、`'lax'`、`'strict'`。写的时候没给的读出来是 `'no_restriction'` |

## 示例

```js
const cookies = session.defaultSession.cookies;
await cookies.set({ url: 'https://example.com/', name: 'token', value: 'abc' });
const list = await cookies.get({ url: 'https://example.com/' });
console.log(JSON.stringify(list[0]));
await cookies.remove('https://example.com/', 'token');
console.log((await cookies.get({ url: 'https://example.com/', name: 'token' })).length);
```

**结果**：先输出 `{"name":"token","value":"abc","domain":"example.com","hostOnly":true,"path":"/","secure":false,"httpOnly":false,"session":true,"sameSite":"no_restriction"}`，再输出 `0`。

## 对应的 Android API

默认分区是系统的 `CookieManager.getInstance()`，别的分区是 AndroidX `webkit` 的 `Profile.getCookieManager()`。读用 `CookieManagerCompat.getCookieInfo()`，写用 `CookieManager.setCookie()`，写完 `flush()`。写法照 Electron 的 `ses.cookies`。

## 参见

- [`Session`](../session.md)
- [管理网页的登录状态](../../guides/web-login.md)
