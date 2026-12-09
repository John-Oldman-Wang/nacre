---
type: reference
native: "android.content.Context#getSystemService"
---

# `Application`：`biometricManager` 属性

**`biometricManager`** 只读属性是 App 的 [`BiometricManager`](../biometric-manager.md)：能不能用指纹、人脸或锁屏密码验证用户，系统怎么称呼这些验证方式，用户上一次验证通过的时刻。

## 值

一个 `BiometricManager`。

- 可读：是。每次读到的是同一个对象，`application.biometricManager === application.biometricManager` 是 `true`。
- 可写：否。
- 在 `main.js` 的最外层就能读，不用等页面。
- 读这个属性不需要声明权限。调它的方法之前，要在 `nacre.config.json` 的 `permissions` 里声明 `android.permission.USE_BIOMETRIC`。

## 示例

```js
const manager = application.biometricManager;
console.log(manager instanceof BiometricManager, manager === application.biometricManager);
```

**结果**：控制台输出 `true true`。

## 对应的 Android API

`Context.getSystemService(BiometricManager.class)`。

## 参见

- [`BiometricManager`](../biometric-manager.md)
- [用指纹、人脸或锁屏密码验证用户](../../guides/biometrics.md)
