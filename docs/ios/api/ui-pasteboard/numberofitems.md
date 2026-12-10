---
type: reference
native: UIPasteboard.numberOfItems
---

# `UIPasteboard`：`numberOfItems` 属性

**`numberOfItems`** 属性是剪贴板里条目的个数。它只查询，不取内容，不会弹出系统提示。

## 值

整数，单位是条。

- 只读。给它赋值抛 `TypeError`。
- 空的剪贴板是 0。
- 一条是用户复制的一样东西，一条可以有几种表示，见[条目和类型](../ui-pasteboard.md#条目和类型)。写 [`strings`](strings.md)、[`URLs`](urls.md)、[`images`](images.md)、[`colors`](colors.md) 时一个元素是一条；写 [`items`](items.md) 时数组的一个元素是一条。
- 条目的下标从 0 到 `numberOfItems - 1`。按下标查的方法，下标超出这个范围抛 `RangeError`。
- 这个 App 自己改了内容时派发 [`change`](change-event.md) 事件。别的 App 改了内容时没有事件，见 [`changeCount`](changecount.md)。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.strings = ['alpha', 'beta'];
console.log(scratch.numberOfItems);
UIPasteboard.removePasteboardWithName(scratch.name);
```

**结果**：输出 `2`。

## 对应的 iOS API

`UIPasteboard.numberOfItems`。

## 参见

- [`items`](items.md)
- [`pasteboardTypesForItemSet()`](pasteboardtypesforitemset.md)：每条有哪几种表示
