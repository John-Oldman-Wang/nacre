---
type: reference
native: "android.content.Context#checkSelfPermission"
---

# `Application`：`checkSelfPermission()` 方法

**`checkSelfPermission()`** 方法返回 App 现在有没有某个权限。

## 语法

```
checkSelfPermission(permission)
```

### 参数

**`permission`**

字符串，权限的全名，比如 `'android.permission.CAMERA'`，和 `nacre.config.json` 的 `permissions` 里写的一样。不是字符串的值按 `String()` 转换，`null` 和 `undefined` 得到空字符串。

### 返回值

字符串：

- `'granted'`：App 有这个权限。
- `'denied'`：App 没有这个权限。App 没声明的权限、系统里没有的权限，也是 `'denied'`。

### 异常

**`TypeError`**

- 一个参数都没传：`Failed to execute 'checkSelfPermission' on 'Application': 1 argument required, but only 0 present.`
- 权限名是空字符串：`Failed to execute 'checkSelfPermission' on 'Application': the permission name is empty`

## 说明

- 装上 App 就有的权限（比如联网的 `android.permission.INTERNET`）读出来是 `'granted'`。要用户同意的权限（相机、麦克风、定位这类）一开始是 `'denied'`，用 [`requestPermissions()`](../activity/requestpermissions.md) 向用户申请。
- 用户可以在系统设置里给 App 授予、撤销权限。授予时 App 收不到任何通知，再调一次 `checkSelfPermission()` 就读到 `'granted'`。撤销时系统结束 App 的进程，用户再打开 App 时从 `main.js` 重新开始。所以每次要用权限之前读一次，比如在页面的 [`resume`](../activity/resume-event.md) 里，不要只在启动时读。
- 结果是 App 的，和哪个页面无关。一个页面都没有时也能调用。

## 示例

```js
const state = application.checkSelfPermission('android.permission.CAMERA');
console.log(state);
```

**结果**：`nacre.config.json` 的 `permissions` 里写了 `android.permission.CAMERA`、还没向用户申请过时，控制台输出 `denied`。

## 对应的 Android API

`Context.checkSelfPermission(permission)`。Java 返回整数 `PackageManager.PERMISSION_GRANTED`、`PERMISSION_DENIED`，JS 里是 `'granted'`、`'denied'`。Java 里页面也有这个方法（页面也是一个 `Context`），结果和 App 的一样，JS 里只放在 `application` 上。

## 参见

- [申请运行时权限](../../guides/permissions.md)
- [`requestPermissions()`](../activity/requestpermissions.md)：向用户申请
- [`shouldShowRequestPermissionRationale()`](../activity/shouldshowrequestpermissionrationale.md)：要不要先向用户解释
- [配置 App](../../guides/project-config.md#声明权限)：在 `nacre.config.json` 里声明权限
