---
type: reference
native: "android.content.Context#getPackageName"
---

# `Application`：`packageName` 属性

**`packageName`** 只读属性是 App 的包名，比如 `'com.example.shop'`。包名是 App 在系统里和应用商店里的唯一标识。

## 值

字符串。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 来自项目 `nacre.config.json` 里的 `applicationId`。
- App 运行期间不变，所以没有变化事件。
- 一个页面都没有时也读得到。

## 示例

```js
console.log(application.packageName);
```

**结果**：`applicationId` 是 `com.example.shop` 的 App 输出 `com.example.shop`。

## 对应的 Android API

`Context.getPackageName()`。

## 参见

- [`versionName`](versionname.md)、[`versionCode`](versioncode.md)
- [配置 App](../../guides/project-config.md)：`nacre.config.json` 里的 `applicationId`
