---
type: reference
native: DDMatchMoneyAmount.amount
---

# `DDMatchMoneyAmount`：`amount` 属性

**`amount`** 属性是数额。

## 值

数。

- 只读。给它赋值抛 `TypeError`。
- 数额，比如文字里的 `$12.50` 是 `12.5`。
- 不会变，没有变化事件。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'It costs $12.50.';
scratch.detectValuesForPatterns(['moneyAmount']).then((found) => {
  const match = found.moneyAmount === undefined ? undefined : found.moneyAmount[0];
  console.log(match === undefined ? '没认出来' : match.amount);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**结果**：输出 `12.5`。

## 对应的 iOS API

`DDMatchMoneyAmount.amount`。

## 参见

- [`DDMatchMoneyAmount`](../dd-match-money-amount.md)
