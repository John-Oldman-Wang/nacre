---
type: reference
native: "android.app.Activity#requestPermissions"
---

# `Activity`：`requestPermissions()` 方法

**`requestPermissions()`** 方法用系统的对话框向用户申请权限，返回一个 `Promise`，用户答完之后兑现成每个权限的结果。

运行时权限是要用户同意才有的权限，比如相机、麦克风、定位。App 要先在 `nacre.config.json` 的 `permissions` 里声明，再在用到的时候向用户申请。

## 语法

```
requestPermissions(permissions)
```

### 参数

**`permissions`**

权限全名的数组，比如 `['android.permission.CAMERA']`。别的可迭代对象（比如 `Set`）也行，字符串不算。每一项按 `String()` 转换。同一个名字写了两次只申请一次。

每个权限都要在 `nacre.config.json` 的 `permissions` 里声明过，或者由 App 用到的库在它自己的清单里声明过。

### 返回值

`Promise<object>`。用户答完之后兑现成一个对象：键是申请的权限名，按申请的顺序排；值是 `'granted'`（同意了）或 `'denied'`（没同意）。比如 `{ 'android.permission.CAMERA': 'granted', 'android.permission.RECORD_AUDIO': 'denied' }`。

用户没同意不算出错，`Promise` 照样兑现，值是 `'denied'`。下面两种情况拒绝，错误是 `DOMException`，`name` 是 `AbortError`：

- 用户答之前页面就销毁了。
- 系统取消了这次申请：App 里别的代码同时在这个页面上申请了权限。

### 异常

下面这些在调用时当场抛出，什么都不会申请。

**`TypeError`**

- 一个参数都没传：`Failed to execute 'requestPermissions' on 'Activity': 1 argument required, but only 0 present.`
- `permissions` 不是数组或别的可迭代对象：`Failed to execute 'requestPermissions' on 'Activity': expected an array of permission names, got "android.permission.CAMERA"`（`got` 后面是传进来的值）。
- 有一个权限没声明：`Failed to execute 'requestPermissions' on 'Activity': "android.permission.READ_CALENDAR" is not declared in the App's manifest; add it to "permissions" in nacre.config.json. Declared: …`。`Declared:` 后面列出 App 声明了的全部权限，用 ` / ` 隔开，其中也有库声明的。

**`RangeError`**

- `permissions` 是空的：`Failed to execute 'requestPermissions' on 'Activity': at least one permission name is required`

**`DOMException`**

- 页面已经销毁，`InvalidStateError`：`Failed to execute 'requestPermissions' on 'Activity': the activity has been destroyed`
- 这个页面上一次申请还在等用户回答，`InvalidStateError`：`Failed to execute 'requestPermissions' on 'Activity': another permission request on this activity is still waiting for its answer`。Android 一个页面同时只能有一个申请，等上一个的 `Promise` 兑现或拒绝之后再申请。

## 说明

- 申请的权限全都已经有了时，不弹对话框，`Promise` 直接兑现，值都是 `'granted'`。
- 对话框是系统的，盖在页面上面。对话框弹出来时页面失去输入焦点：[`hasWindowFocus`](haswindowfocus.md) 变成 `false`，页面收到 [`blur`](blur-event.md)；关掉之后收到 [`focus`](focus-event.md)。
- 一次申请好几个权限时，系统一个一个地问，等全部答完才兑现。**未在真机验证。**
- 装上 App 就有的权限（比如 `android.permission.INTERNET`）不弹对话框，结果是 `'granted'`。
- 用户拒绝过一次之后再申请，对话框还会弹出来。拒绝两次之后，Android 不再弹对话框，直接得到 `'denied'`，只能让用户去系统设置里打开，这一条**未在真机验证**。 要不要先向用户解释，看 [`shouldShowRequestPermissionRationale()`](shouldshowrequestpermissionrationale.md)。
- 悬浮窗、精确闹钟、访问所有文件这类特殊权限要用户在系统设置里打开，不能用这个方法申请，结果是 `'denied'`。**未在真机验证。**
- 结果兑现之前 App 的进程被系统结束了（比如用户在对话框弹着时去设置里改了权限），这次的结果就丢了，用户再打开 App 时从 `main.js` 重新开始。

## 示例

```js
application.addEventListener('activitycreate', async (e) => {
  const activity = e.activity;
  const result = await activity.requestPermissions(['android.permission.CAMERA']);
  console.log(result['android.permission.CAMERA']);
});
```

**效果**：页面建好时弹出系统的对话框，问用户是否允许 App 拍照。用户点「使用应用时」，控制台输出 `granted`；点「不允许」，输出 `denied`。

`nacre.config.json` 里要先声明：

```json
{
  "permissions": ["android.permission.CAMERA"]
}
```

## 对应的 Android API

`Activity.requestPermissions(permissions, requestCode)`，结果在页面的 `onRequestPermissionsResult(requestCode, permissions, grantResults)` 里。JS 里不传 `requestCode`，结果是 `Promise` 兑现的对象，值是 `'granted'`、`'denied'`，不是 `PERMISSION_GRANTED`、`PERMISSION_DENIED`。Java 里同时申请第二次时，第二次收到空的结果；JS 里当场抛 `InvalidStateError`。Java 里申请没声明的权限会直接收到 `PERMISSION_DENIED`；JS 里当场抛 `TypeError`。

## 参见

- [申请运行时权限](../../guides/permissions.md)
- [`checkSelfPermission()`](../application/checkselfpermission.md)：现在有没有某个权限
- [`shouldShowRequestPermissionRationale()`](shouldshowrequestpermissionrationale.md)：要不要先向用户解释
- [配置 App](../../guides/project-config.md#声明权限)：在 `nacre.config.json` 里声明权限
