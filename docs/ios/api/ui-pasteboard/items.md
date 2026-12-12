---
type: reference
native: UIPasteboard.items
---

# `UIPasteboard`：`items` 属性

**`items`** 属性是剪贴板里全部的内容：一条一个对象，键是类型标识符，值是这种表示的内容。读它取出内容，写它替换内容。

## 值

对象的数组。条目、类型和值怎么对应，见[条目和类型](../ui-pasteboard.md#条目和类型)和[值怎么对应](../ui-pasteboard.md#值怎么对应)。

- 可读，可写。
- 读：数组的一个元素是一条，顺序和条目一样。剪贴板是空的时候是空数组 `[]`。每次读得到新的对象，改它们不影响剪贴板。
- 读出来的值：文字是字符串，数是数，布尔是布尔，日期是 `Date`，二进制数据是 `Blob`，网址是 `URL` 对象，图片是 `UIImage`，颜色是 `UIColor`，带格式的文字是 `NSAttributedString`，数组和字典是数组和普通对象。哪种表示读出来是哪一种由系统存的数据决定：比如 `'public.png'` 下放的图片，读回来可能是 `UIImage`，也可能是 PNG 的字节（`Blob`）。
- 读出来的值里 JS 没有对应的（别的 App 放的），这个值被略去，控制台打一条警告。
- 写一个数组：替换剪贴板里原有的全部内容。和 [`setItems()`](setitems.md) 不带 options 一样。
- 写的时候键可以写 `'automatic'`：系统按值自己决定放哪几种表示。读回来时没有这个键。
- 值是 `undefined` 的键当没写。写空数组 `[]` 清空剪贴板。

> **注意**：内容来自别的 App 时，读 `items` 会弹出系统提示，用户回应之前这一行不返回。见[读取时的系统提示](../ui-pasteboard.md#读取时的系统提示)。只想知道有几条、有哪几种表示，读 [`numberOfItems`](numberofitems.md)、用 [`pasteboardTypesForItemSet()`](pasteboardtypesforitemset.md)。

### 写错时

写错时抛异常，剪贴板不变。

- 写的不是数组：`TypeError: items must be an array of objects whose keys are types, got …`。
- 有一条不是对象：`TypeError: items[0] must be an object whose keys are types, got "x"`。
- 类型是空字符串：`TypeError: items[0]: a type cannot be an empty string`。
- 值是剪贴板放不了的东西（`null`、函数、`Symbol`、`NaN`、`Infinity`、`Map` 这类不是普通对象的对象、有环的结构、有落单代理项的字符串），或者在数组、字典里放了 `URL`、`UIImage`、`UIColor`、`NSAttributedString`：`DataCloneError`，报错写出是哪个位置，比如 `items[1]["com.example.x"].a[1]: function cannot be put on the pasteboard; a pasteboard holds strings, finite numbers, booleans, Dates, Blobs, and arrays and plain objects of those`。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.items = [
  { 'public.utf8-plain-text': 'hello', 'public.html': '<b>hello</b>' },
  { 'com.example.order': { id: 42, paid: true, at: new Date(1700000000000) } },
];
const items = scratch.items;
console.log(items.length, items[0]['public.html']);
const order = /** @type {{ id: number, at: Date }} */ (items[1]['com.example.order']);
console.log(order.id, order.at instanceof Date);
UIPasteboard.removePasteboardWithName(scratch.name);
```

**结果**：先输出 `2 <b>hello</b>`，再输出 `42 true`。

## 对应的 iOS API

`UIPasteboard.items`。ObjC 里一条是 `NSDictionary<NSString *, id>`，值的对应见[值怎么对应](../ui-pasteboard.md#值怎么对应)。`'automatic'` 键是 `UIPasteboardTypeAutomatic`。

## 参见

- [`setItems()`](setitems.md)：写的时候设过期时间、只留在这台设备上
- [`addItems()`](additems.md)：在后面加
- [一样东西放几种表示](../../guides/clipboard.md#一样东西放几种表示)
