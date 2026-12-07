---
type: reference
native: android.os.Build.VERSION
---

# `Build.VERSION` 静态属性

**`Build.VERSION`** 静态属性是手机上这一版 Android 的版本信息：给用户看的版本号、API 级别、安全补丁的日期。

API 级别是 Android 系统接口的版本号，一个整数：30 是 Android 11，37 是 Android 17。按系统版本决定用不用某个功能时，比的是它。

## 值

一个冻结的对象，有下面这些字段：

| 字段 | 类型 | 意思 |
| --- | --- | --- |
| `SDK_INT` | 整数 | API 级别，比如 37 |
| `RELEASE` | 字符串 | 给用户看的版本号，比如 `'17'` |
| `SECURITY_PATCH` | 字符串 | 安全补丁的日期，`'YYYY-MM-DD'` |
| `CODENAME` | 字符串 | 正式版是 `'REL'`，预览版是预览版的代号 |
| `RELEASE_OR_CODENAME` | 字符串 | 正式版是 `RELEASE`，预览版是 `CODENAME` |
| `PREVIEW_SDK_INT` | 整数 | 正式版是 0，预览版是预览的序号 |
| `INCREMENTAL` | 字符串 | 这一版构建的内部编号 |
| `BASE_OS` | 字符串 | 这一版系统是在哪一版构建上更新来的；第一个正式版是空字符串 |
| `MEDIA_PERFORMANCE_CLASS` | 整数 | 设备声明的媒体性能等级，比如 33；没有声明是 0。Android 12 起才有 |
| `RELEASE_OR_PREVIEW_DISPLAY` | 字符串 | 给用户看的版本，预览版也是能读懂的写法。Android 13 起才有 |
| `SDK_INT_FULL` | 整数 | 带小版本的 API 级别：`SDK_INT × 100000 + 小版本号`，Android 16 的第二次季度更新（QPR2）是 3600001。Android 16 起才有 |

- 可读：是。每次读到同一个对象。
- 可写：否。给 `Build.VERSION` 赋值抛 `TypeError`；对象是冻结的，给它的字段赋值也抛 `TypeError`。
- 后来才有的字段，在更老的系统上不在对象里：`'SDK_INT_FULL' in Build.VERSION` 是 `false`，读到 `undefined`。
- 它属于手机上装的这一版系统，App 运行期间不变，没有变化通知。
- `SDK_INT`、`RELEASE`、`SECURITY_PATCH`、`CODENAME`、`INCREMENTAL` 和手机的系统属性 `ro.build.version.sdk`、`ro.build.version.release`、`ro.build.version.security_patch`、`ro.build.version.codename`、`ro.build.version.incremental` 的值相同（`SDK_INT` 是它的数）。

## 示例

### 按系统版本决定用不用一个功能

```js
if (Build.VERSION.SDK_INT >= 31) {
  console.log('Android 12 或更新，主芯片', Build.SOC_MODEL);
} else {
  console.log('Android 11');
}
console.log('Android ' + Build.VERSION.RELEASE + '，安全补丁 ' + Build.VERSION.SECURITY_PATCH);
```

**结果**：Android 12 起输出 `Android 12 或更新，主芯片` 和芯片型号；再输出系统版本和安全补丁的日期。

## 对应的 Android API

`Build.VERSION` 的静态字段，名字一样。写法不同的几处：

| Java | JS |
| --- | --- |
| `Build.VERSION.SDK_INT >= Build.VERSION_CODES.S` | `Build.VERSION.SDK_INT >= 31` |
| `Build.getMajorSdkVersion(Build.VERSION.SDK_INT_FULL)` | `Math.floor(Build.VERSION.SDK_INT_FULL / 100000)` |
| `Build.getMinorSdkVersion(Build.VERSION.SDK_INT_FULL)` | `Build.VERSION.SDK_INT_FULL % 100000` |

## 参见

- [`Build`](../build.md)
- [`Build.getBackportedFixStatus()`](getbackportedfixstatus.md)：一个已知问题在这台手机上修了没有
