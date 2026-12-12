---
type: reference
native: DDMatchPostalAddress
---

# `DDMatchPostalAddress`

**`DDMatchPostalAddress`** 表示文字里认出来的一个邮政地址。

[`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md) 的模式里写了 `'postalAddress'`，结果的 `postalAddress` 键是它的数组：文字里有几个，数组里就有几个。

**继承关系**：`EventTarget` → `NSObject` → [`DDMatch`](dd-match.md) → `DDMatchPostalAddress`

## 构造函数

不能用 `new` 创建。`new DDMatchPostalAddress()` 抛 `TypeError: Illegal constructor: DDMatchPostalAddress is created by the runtime, not by new`。

## 实例属性

还继承 [`DDMatch`](dd-match.md) 的 [`matchedString`](dd-match/matchedstring.md)：认出来的那段原文。

| 属性 | 说明 |
| --- | --- |
| [`street`](dd-match-postal-address/street.md) <small>只读</small> | 街道和门牌号 |
| [`city`](dd-match-postal-address/city.md) <small>只读</small> | 城市，比如 `'Cupertino'` |
| [`state`](dd-match-postal-address/state.md) <small>只读</small> | 州或省 |
| [`postalCode`](dd-match-postal-address/postalcode.md) <small>只读</small> | 邮政编码 |
| [`country`](dd-match-postal-address/country.md) <small>只读</small> | 国家 |

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = '1 Infinite Loop, Cupertino, CA 95014';
scratch.detectValuesForPatterns(['postalAddress']).then((found) => {
  const match = found.postalAddress === undefined ? undefined : found.postalAddress[0];
  console.log(match === undefined ? '没认出来' : match.city);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**结果**：输出 `Cupertino`。

## 对应的 iOS API

| ObjC | JS |
| --- | --- |
| `DDMatchPostalAddress.street` | `match.street` |
| `DDMatchPostalAddress.city` | `match.city` |
| `DDMatchPostalAddress.state` | `match.state` |
| `DDMatchPostalAddress.postalCode` | `match.postalCode` |
| `DDMatchPostalAddress.country` | `match.country` |

## 参见

- [`DDMatch`](dd-match.md)
- [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md)
