---
type: reference
native: "android.provider.MediaStore#VOLUME_EXTERNAL_PRIMARY"
---

# `MediaStore.VOLUME_EXTERNAL_PRIMARY` 静态属性

**`MediaStore.VOLUME_EXTERNAL_PRIMARY`** 静态属性是手机自带的那块共享存储（主卷）的卷名。

## 值

字符串 `'external_primary'`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- App 运行期间不变，没有变化通知。
- 把它交给集合的 `getContentUri()`，得到主卷上这个集合的地址。往媒体库里存新文件时，用这个地址。

## 示例

```js
console.log(MediaStore.VOLUME_EXTERNAL_PRIMARY);
console.log(MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY));
```

**结果**：控制台输出 `external_primary` 和 `content://media/external_primary/images/media`。

## 对应的 Android API

`MediaStore.VOLUME_EXTERNAL_PRIMARY`。

## 参见

- [`MediaStore.VOLUME_EXTERNAL`](volume_external.md)：所有存储卷合在一起
- [`insert()`](../content-resolver/insert.md)：往集合里加一条记录
- [`MediaStore`](../media-store.md)
