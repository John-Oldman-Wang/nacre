---
type: reference
native: "-[NSTextAttachment init]"
---

# `NSTextAttachment()` constructor

The **`NSTextAttachment()`** constructor creates an empty attachment.

## Syntax

```
new NSTextAttachment()
```

### Parameters

None.

### Return value

A new `NSTextAttachment`. [`image`](image.md) is `null` and [`bounds`](bounds.md) is all `0`.

### Exceptions

None.

## Description

It can be subclassed with `class … extends NSTextAttachment`; the system doesn't call methods the subclass overrides. See [Subclassing native classes](../native-classes.md#subclassing-native-classes).

## Examples

```js
const attachment = new NSTextAttachment();
attachment.image = UIImage.systemImageNamed('star.fill');
console.log(attachment.image !== null);
```

**Result**: the console logs `true`.

## Corresponding iOS API

`[[NSTextAttachment alloc] init]`.

## See also

- [`NSTextAttachment.textAttachmentWithImage()`](textattachmentwithimage.md)
