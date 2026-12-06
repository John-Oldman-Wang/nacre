---
type: reference
native: "-[NSTextAttachment init]"
---

# `NSTextAttachment()` 构造函数

**`NSTextAttachment()`** 构造函数创建一个空的附件。

## 语法

```
new NSTextAttachment()
```

### 参数

无。

### 返回值

新建的 `NSTextAttachment`。[`image`](image.md) 是 `null`，[`bounds`](bounds.md) 全是 `0`。

### 异常

无。

## 说明

可以用 `class … extends NSTextAttachment` 继承，系统不调用子类覆写的方法，见[继承原生类](../native-classes.md#继承原生类)。

## 示例

```js
const attachment = new NSTextAttachment();
attachment.image = UIImage.systemImageNamed('star.fill');
console.log(attachment.image !== null);
```

**结果**：控制台输出 `true`。

## 对应的 iOS API

`[[NSTextAttachment alloc] init]`。

## 参见

- [`NSTextAttachment.textAttachmentWithImage()`](textattachmentwithimage.md)
