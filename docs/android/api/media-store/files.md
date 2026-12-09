---
type: reference
native: android.provider.MediaStore.Files
---

# `MediaStore.Files` 静态属性

**`MediaStore.Files`** 静态属性给出媒体库里所有类型的文件合在一起的那个集合的地址：图片、视频、音频、下载和别的文件都在里面。

## 值

一个冻结的对象，只有一个成员 `getContentUri(volumeName)`：某一个存储卷上这个集合的地址，见下面。它没有 `EXTERNAL_CONTENT_URI`。

- 可读：是。每次读到同一个对象。
- 可写：否。给 `MediaStore.Files` 赋值抛 `TypeError`；对象是冻结的，给它的成员赋值也抛 `TypeError`。
- App 运行期间不变，没有变化通知。

### `getContentUri()`

```
MediaStore.Files.getContentUri(volumeName)
```

**`volumeName`**

存储卷的卷名，字符串，比如 [`MediaStore.VOLUME_EXTERNAL`](volume_external.md)。按字符串转换（`String()`），`null` 和 `undefined` 当空串。

返回这个卷上这个集合的地址：`'content://media/<卷名>/file'`。它只拼出地址，不检查这个卷在不在。

抛 `TypeError`：

- 没传参数：`Failed to execute 'getContentUri': 1 argument required, but only 0 present.`
- 卷名是空串：`Failed to execute 'getContentUri': the volume name is empty`

## 示例

```js
console.log(MediaStore.Files.getContentUri(MediaStore.VOLUME_EXTERNAL));
```

**结果**：控制台输出 `content://media/external/file`。

## 对应的 Android API

`MediaStore.Files.getContentUri(String volumeName)`。Java 给的是 `Uri`，这里是字符串。

## 参见

- [`MediaStore.Downloads`](downloads.md)：下载目录里的文件
- [`MediaStore`](../media-store.md)
