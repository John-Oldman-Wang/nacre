---
type: reference
native: DDMatchMoneyAmount.currency
---

# `DDMatchMoneyAmount`：`currency` 属性

**`currency`** 属性是币种，是三个字母的货币代码。

## 值

字符串。

- 只读。给它赋值抛 `TypeError`。
- 币种，是三个字母的货币代码，比如 `'USD'`。
- 不会变，没有变化事件。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'It costs $12.50.';
scratch.detectValuesForPatterns(['moneyAmount']).then((found) => {
  const match = found.moneyAmount === undefined ? undefined : found.moneyAmount[0];
  console.log(match === undefined ? '没认出来' : match.currency);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**结果**：输出 `USD`。

## 对应的 iOS API

`DDMatchMoneyAmount.currency`。

## 参见

- [`DDMatchMoneyAmount`](../dd-match-money-amount.md)
