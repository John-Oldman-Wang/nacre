---
type: reference
native: "android.content.pm.PackageInfo#versionName"
---

# `Application`：`versionName` 属性

**`versionName`** 只读属性是 App 给用户看的版本名，比如 `'1.2.0'`。

## 值

字符串，或者 `null`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 来自项目 `nacre.config.json` 里的 `versionName`。没写时 CLI 生成的工程用 `'0.1.0'`。
- 安装包里没有版本名时是 `null`。
- App 运行期间不变，所以没有变化事件。
- 一个页面都没有时也读得到。

## 示例

```js
const label = new TextView();
label.text = '版本 ' + (application.versionName ?? '未知');
```

**效果**：`versionName` 是 `1.2.0` 的 App，`label` 放进页面后显示「版本 1.2.0」。

## 对应的 Android API

`PackageManager.getPackageInfo(packageName, 0).versionName`。

## 参见

- [`versionCode`](versioncode.md)：程序用来比较新旧的版本号
- [`packageName`](packagename.md)
- [配置 App](../../guides/project-config.md)
