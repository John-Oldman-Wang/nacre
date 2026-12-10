---
type: reference
native: DDMatchMoneyAmount
---

# `DDMatchMoneyAmount`

**`DDMatchMoneyAmount`** 表示文字里认出来的一个金额。

[`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md) 的模式里写了 `'moneyAmount'`，结果的 `moneyAmount` 键是它的数组：文字里有几个，数组里就有几个。

**继承关系**：`EventTarget` → `NSObject` → [`DDMatch`](dd-match.md) → `DDMatchMoneyAmount`

## 构造函数

不能用 `new` 创建。`new DDMatchMoneyAmount()` 抛 `TypeError: Illegal constructor: DDMatchMoneyAmount is created by the runtime, not by new`。

## 实例属性

还继承 [`DDMatch`](dd-match.md) 的 [`matchedString`](dd-match/matchedstring.md)：认出来的那段原文。

| 属性 | 说明 |
| --- | --- |
| [`currency`](dd-match-money-amount/currency.md) <small>只读</small> | 币种，是三个字母的货币代码，比如 `'USD'` |
| [`amount`](dd-match-money-amount/amount.md) <small>只读</small> | 数额，比如文字里的 `$12.50` 是 `12.5` |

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

| ObjC | JS |
| --- | --- |
| `DDMatchMoneyAmount.currency` | `match.currency` |
| `DDMatchMoneyAmount.amount` | `match.amount` |

## 参见

- [`DDMatch`](dd-match.md)
- [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md)
