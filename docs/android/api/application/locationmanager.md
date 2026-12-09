---
type: reference
native: "android.content.Context#getSystemService"
---

# `Application`：`locationManager` 属性

**`locationManager`** 只读属性是 App 的 [`LocationManager`](../location-manager.md)：取位置、持续收位置、系统的「位置信息」开关。

## 值

一个 `LocationManager`。

- 可读：是。每次读到的是同一个对象，`application.locationManager === application.locationManager` 是 `true`。
- 可写：否。
- 在 `main.js` 的最外层就能读，不用等页面。读它不要定位权限，取位置才要。

## 示例

```js
const manager = application.locationManager;
console.log(manager instanceof LocationManager, manager === application.locationManager);
```

**结果**：控制台输出 `true true`。

## 对应的 Android API

`Context.getSystemService(LocationManager.class)`。

## 参见

- [`LocationManager`](../location-manager.md)
- [获取位置](../../guides/location.md)
