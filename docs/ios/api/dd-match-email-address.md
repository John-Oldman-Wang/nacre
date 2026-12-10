---
type: reference
native: DDMatchEmailAddress
---

# `DDMatchEmailAddress`

**`DDMatchEmailAddress`** 表示文字里认出来的一个邮箱地址。

[`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md) 的模式里写了 `'emailAddress'`，结果的 `emailAddress` 键是它的数组：文字里有几个，数组里就有几个。

**继承关系**：`EventTarget` → `NSObject` → [`DDMatch`](dd-match.md) → `DDMatchEmailAddress`

## 构造函数

不能用 `new` 创建。`new DDMatchEmailAddress()` 抛 `TypeError: Illegal constructor: DDMatchEmailAddress is created by the runtime, not by new`。

## 实例属性

还继承 [`DDMatch`](dd-match.md) 的 [`matchedString`](dd-match/matchedstring.md)：认出来的那段原文。

| 属性 | 说明 |
| --- | --- |
| [`emailAddress`](dd-match-email-address/emailaddress.md) <small>只读</small> | 邮箱地址，比如 `'someone@example.com'` |
| [`label`](dd-match-email-address/label.md) <small>只读</small> | 地址的标签 |

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Mail someone@example.com.';
scratch.detectValuesForPatterns(['emailAddress']).then((found) => {
  const match = found.emailAddress === undefined ? undefined : found.emailAddress[0];
  console.log(match === undefined ? '没认出来' : match.emailAddress);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**结果**：输出 `someone@example.com`。

## 对应的 iOS API

| ObjC | JS |
| --- | --- |
| `DDMatchEmailAddress.emailAddress` | `match.emailAddress` |
| `DDMatchEmailAddress.label` | `match.label` |

## 参见

- [`DDMatch`](dd-match.md)
- [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md)
