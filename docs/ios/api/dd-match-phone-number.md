---
type: reference
native: DDMatchPhoneNumber
---

# `DDMatchPhoneNumber`

**`DDMatchPhoneNumber`** 表示文字里认出来的一个电话号码。

[`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md) 的模式里写了 `'phoneNumber'`，结果的 `phoneNumber` 键是它的数组：文字里有几个，数组里就有几个。

**继承关系**：`EventTarget` → `NSObject` → [`DDMatch`](dd-match.md) → `DDMatchPhoneNumber`

## 构造函数

不能用 `new` 创建。`new DDMatchPhoneNumber()` 抛 `TypeError: Illegal constructor: DDMatchPhoneNumber is created by the runtime, not by new`。

## 实例属性

还继承 [`DDMatch`](dd-match.md) 的 [`matchedString`](dd-match/matchedstring.md)：认出来的那段原文。

| 属性 | 说明 |
| --- | --- |
| [`phoneNumber`](dd-match-phone-number/phonenumber.md) <small>只读</small> | 电话号码，按文字里的写法 |
| [`label`](dd-match-phone-number/label.md) <small>只读</small> | 号码的标签，比如文字里写明的「手机」「工作」 |

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Call +1 408 555 0100.';
scratch.detectValuesForPatterns(['phoneNumber']).then((found) => {
  const match = found.phoneNumber === undefined ? undefined : found.phoneNumber[0];
  console.log(match === undefined ? '没认出来' : match.phoneNumber);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**结果**：认出来时输出 `phoneNumber` 的值。

## 对应的 iOS API

| ObjC | JS |
| --- | --- |
| `DDMatchPhoneNumber.phoneNumber` | `match.phoneNumber` |
| `DDMatchPhoneNumber.label` | `match.label` |

## 参见

- [`DDMatch`](dd-match.md)
- [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md)
