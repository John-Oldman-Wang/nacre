---
type: reference
native: "android.provider.MediaStore#VOLUME_EXTERNAL"
---

# `MediaStore.VOLUME_EXTERNAL` 静态属性

**`MediaStore.VOLUME_EXTERNAL`** 静态属性是把手机上所有存储卷合在一起看的那个卷名。存储卷是共享存储里的一块：手机自带的那块是一个卷，插上的存储卡、U 盘各是一个卷。

## 值

字符串 `'external'`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- App 运行期间不变，没有变化通知。
- 每个集合的 `EXTERNAL_CONTENT_URI` 都是这个卷上的地址：`MediaStore.Images.Media.EXTERNAL_CONTENT_URI` 是 `'content://media/external/images/media'`。
- 存新文件时不用它，用 [`MediaStore.VOLUME_EXTERNAL_PRIMARY`](volume_external_primary.md) 上的集合。

## 示例

```js
console.log(MediaStore.VOLUME_EXTERNAL);
console.log(MediaStore.Files.getContentUri(MediaStore.VOLUME_EXTERNAL));
```

**结果**：控制台输出 `external` 和 `content://media/external/file`。

## 对应的 Android API

`MediaStore.VOLUME_EXTERNAL`。

## 参见

- [`MediaStore.VOLUME_EXTERNAL_PRIMARY`](volume_external_primary.md)：手机自带的主卷
- [`MediaStore`](../media-store.md)
