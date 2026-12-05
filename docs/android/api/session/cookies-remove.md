---
type: reference
native: "android.webkit.CookieManager#setCookie"
---

# `Session`：`cookies.remove()` 方法

**`cookies.remove()`** 方法删掉这个分区里、发往某个地址的请求会带上的、这个名字的 cookie。

## 语法

```
cookies.remove(url, name)
```

### 参数

**`url`**

`http` 或 `https` 的地址，按 `String()` 转换。删的是发往这个地址的请求会带上的那些：只属于这个主机的，和写在它的上级域名上的（比如 `domain` 是 `.example.com` 的）都算。

**`name`**

cookie 的名字，按 `String()` 转换。

### 返回值

一个 `Promise`，删完之后兑现成 `undefined`。没有对得上的 cookie 时什么都不做，照样兑现。

别的地址的同名 cookie 不受影响：删 `https://a.example.com/` 下的 `token`，只属于 `other.example.org` 的 `token` 还在。

### 异常

不当场抛，都是 `Promise` 被拒绝：

**`TypeError`**

- `url` 不是合法的地址：`cookies.remove: the url is invalid`。
- `url` 不是 `http` 或 `https`：`cookies.remove: the url must be http or https`。

**`DOMException`**

手机上的 Android System WebView 版本太旧：`name` 是 `NotSupportedError`，`cookies.remove: reading cookies needs a newer Android System WebView (GET_COOKIE_INFO)`。

## 示例

```js
const cookies = session.defaultSession.cookies;
await cookies.set({ url: 'https://a.example.com/', name: 'token', value: '1' });
await cookies.set({ url: 'https://a.example.com/', name: 'token', value: '2', domain: 'example.com' });
await cookies.remove('https://a.example.com/', 'token');
console.log((await cookies.get({ url: 'https://a.example.com/', name: 'token' })).length);
```

**结果**：控制台输出 `0`。只属于 `a.example.com` 的和属于 `.example.com` 的两条 `token` 都删掉了。

## 对应的 Android API

系统没有删一条 cookie 的接口。运行时先用 `CookieManagerCompat.getCookieInfo()` 读出这个地址下同名的，再按它原来的域名、路径用 `CookieManager.setCookie()` 写一条已经过期的盖掉。写法照 Electron 的 `cookies.remove()`。

## 参见

- [`cookies.set()`](cookies-set.md)
- [`clearStorageData()`](clearstoragedata.md)：一次清掉整个分区或者一个站点的
