---
type: reference
native: "android.webkit.CookieManager#getInstance"
---

# `session`：`defaultSession` 属性

**`session.defaultSession`** 只读属性是默认的存储分区，一个 [`Session`](../session.md)。

## 值

[`Session`](../session.md)。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 每次读是同一个对象，和 `session.fromPartition('')`、`session.fromPartition('persist:')` 相等。
- 所有建的时候没写 `webPreferences.partition` 的网页都用它：它们的 [`webContents.session`](../web-contents/session.md) 就是这个对象。
- 不需要先建网页，任何时候都能读。

## 示例

```js
const ses = session.defaultSession;
console.log(ses === session.fromPartition(''), ses === new WebView().webContents.session);
```

**结果**：控制台输出 `true true`。

```js
await session.defaultSession.cookies.set({ url: 'https://example.com/', name: 'lang', value: 'zh' });
```

**效果**：默认分区里多了一条属于 `example.com` 的 cookie `lang=zh`，没写分区的网页打开 `https://example.com/` 时读 `document.cookie` 看得到它。

## 对应的 Android API

系统的单例 `CookieManager.getInstance()` 和 `WebStorage.getInstance()`：默认分区就是它们管的那一份。写法照 Electron 的 `session.defaultSession`。

## 参见

- [`session.fromPartition()`](frompartition.md)
- [`Session`](../session.md)
