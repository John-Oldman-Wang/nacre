---
type: reference
native: "java.security.KeyStore#getInstance(\"AndroidKeyStore\")"
---

# `Application`：`keyStore` 属性

**`keyStore`** 只读属性是系统的 `AndroidKeyStore` 密钥库入口，用来在设备安全区中托管不可导出的 AES-GCM 密钥并完成认证加解密。

## 值

[`KeyStore`](../key-store.md)。

- 可读：是。不依赖页面，`main.js` 的顶层就能读。
- 可写：否。给它赋值抛 `TypeError`。
- 每次读到的都是同一个对象。

## 示例

```js
await application.keyStore.generateKey('session.key', { overwrite: true });
const { iv, ciphertext } = await application.keyStore.encrypt('session.key', new TextEncoder().encode('hello'));
const plain = await application.keyStore.decrypt('session.key', ciphertext, { iv });
console.log(new TextDecoder().decode(plain));
```

**结果**：控制台输出 `hello`。

## 对应的 Android API

`java.security.KeyStore.getInstance("AndroidKeyStore")`。整个 App 进程共用这一个入口。

## 参见

- [`KeyStore`](../key-store.md)：生成密钥、查询密钥信息与加解密
- [`storage`](storage.md)：保存密文与 IV 的本地存储
