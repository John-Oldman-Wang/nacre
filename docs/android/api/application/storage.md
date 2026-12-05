---
type: reference
native: "android.content.Context#getSharedPreferences"
---

# `Application`：`storage` 属性

**`storage`** 只读属性是 App 的本地存储，用来存设置和少量状态。

## 值

[`SharedPreferences`](../shared-preferences.md)。

- 可读：是。不依赖页面，`main.js` 的顶层就能读。
- 可写：否。给它赋值抛 `TypeError`。
- 每次读到的都是同一个对象。
- 读写是同步的，[`set()`](../shared-preferences/set.md) 返回时新值已经生效，系统在后台写进手机的存储。App 的进程结束后再打开，值还在。

## 示例

```js
application.storage.set('theme', 'dark');
console.log(application.storage.get('theme'));
```

**结果**：控制台输出 `dark`。

## 对应的 Android API

`Context.getSharedPreferences(name, Context.MODE_PRIVATE)`。名字由运行时定，JS 里只有这一份。

## 参见

- [`SharedPreferences`](../shared-preferences.md)：能存什么、怎么读写
- [`fileSystem`](filesystem.md)：存文件的入口
- [保存用户设置](../../guides/save-settings.md)
