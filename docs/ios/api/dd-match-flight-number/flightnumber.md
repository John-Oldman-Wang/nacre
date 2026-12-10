---
type: reference
native: DDMatchFlightNumber.flightNumber
---

# `DDMatchFlightNumber`：`flightNumber` 属性

**`flightNumber`** 属性是航班号。

## 值

字符串。

- 只读。给它赋值抛 `TypeError`。
- 航班号。
- 不会变，没有变化事件。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Flight UA 123.';
scratch.detectValuesForPatterns(['flightNumber']).then((found) => {
  const match = found.flightNumber === undefined ? undefined : found.flightNumber[0];
  console.log(match === undefined ? '没认出来' : match.flightNumber);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**结果**：认出来时输出 `flightNumber` 的值。

## 对应的 iOS API

`DDMatchFlightNumber.flightNumber`。

## 参见

- [`DDMatchFlightNumber`](../dd-match-flight-number.md)
