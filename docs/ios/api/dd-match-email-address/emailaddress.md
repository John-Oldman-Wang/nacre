---
type: reference
native: DDMatchEmailAddress.emailAddress
---

# `DDMatchEmailAddress`：`emailAddress` 属性

**`emailAddress`** 属性是邮箱地址。

## 值

字符串。

- 只读。给它赋值抛 `TypeError`。
- 邮箱地址，比如 `'someone@example.com'`。
- 不会变，没有变化事件。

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

`DDMatchEmailAddress.emailAddress`。

## 参见

- [`DDMatchEmailAddress`](../dd-match-email-address.md)
