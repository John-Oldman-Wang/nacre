---
type: reference
native: "android.app.Activity#shouldShowRequestPermissionRationale"
---

# `Activity`：`shouldShowRequestPermissionRationale()` 方法

**`shouldShowRequestPermissionRationale()`** 方法返回系统是否建议在申请某个权限之前，先向用户解释 App 为什么要它。

## 语法

```
shouldShowRequestPermissionRationale(permission)
```

### 参数

**`permission`**

字符串，权限的全名，比如 `'android.permission.CAMERA'`。不是字符串的值按 `String()` 转换，`null` 和 `undefined` 得到空字符串。

### 返回值

布尔值：

- `true`：用户拒绝过一次这个权限。再申请之前，先用 App 自己的界面说明为什么要它。
- `false`：其余情况。从没申请过、已经有了、App 没声明这个权限，都是 `false`。用户拒绝了两次、Android 不再弹对话框时，也是 `false`。**最后一种未在真机验证。**

### 异常

**`TypeError`**

- 一个参数都没传：`Failed to execute 'shouldShowRequestPermissionRationale' on 'Activity': 1 argument required, but only 0 present.`
- 权限名是空字符串：`Failed to execute 'shouldShowRequestPermissionRationale' on 'Activity': the permission name is empty`

**`DOMException`**

页面已经销毁时调用，抛 `InvalidStateError`：`Failed to execute 'shouldShowRequestPermissionRationale' on 'Activity': the activity has been destroyed`。

## 说明

- 「从没申请过」和「拒绝了两次」读出来都是 `false`，单看它分不出来。要分的话，在 [`requestPermissions()`](requestpermissions.md) 得到 `'denied'` 之后再读一次：还是 `false`，说明对话框没弹出来，用户只能去系统设置里打开。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const camera = 'android.permission.CAMERA';
  if (activity.shouldShowRequestPermissionRationale(camera)) {
    console.log('先说明为什么要用相机');
  } else {
    console.log('直接申请');
  }
});
```

**效果**：用户还没被问过相机权限时，控制台输出 `直接申请`；拒绝过一次之后，输出 `先说明为什么要用相机`。

## 对应的 Android API

`Activity.shouldShowRequestPermissionRationale(permission)`。

## 参见

- [申请运行时权限](../../guides/permissions.md#先说明为什么要这个权限)
- [`requestPermissions()`](requestpermissions.md)：向用户申请
- [`checkSelfPermission()`](../application/checkselfpermission.md)：现在有没有某个权限
