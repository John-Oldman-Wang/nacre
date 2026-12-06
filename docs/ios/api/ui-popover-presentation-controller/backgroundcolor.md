---
type: reference
native: UIPopoverPresentationController.backgroundColor
---

# `UIPopoverPresentationController`：`backgroundColor` 属性

**`backgroundColor`** 属性是气泡的底色。

## 值

颜色字符串，或者 `null`。写法见[颜色](../ui-color.md)。

- 可读，可写。写入时也收 [`UIColor`](../ui-color.md) 对象。
- 默认值是 `null`：系统的底色。
- 写进去的字符串原样读回来，比如写 `'#ff0000'` 读到 `'#ff0000'`。
- 气泡里的内容有自己的底色时，看不到这个颜色。底部菜单和分享面板上的效果**未验证**。
- 变化时不派发事件：它只有 App 自己能改。

### 写错时

写入认不出的颜色，或者不是字符串、`UIColor`、`null` 的值：不抛异常，属性保持原来的值，控制台输出一条警告。

## 示例

```js
const sheet = UIAlertController.alertControllerWithTitle(null, { preferredStyle: 'actionSheet' });
const popover = sheet.popoverPresentationController;
if (popover) {
  popover.backgroundColor = 'systemIndigo';
  console.log(popover.backgroundColor);
}
```

**结果**：控制台输出 `systemIndigo`。

## 对应的 iOS API

`UIPopoverPresentationController.backgroundColor`。

## 参见

- [颜色](../ui-color.md)
