---
type: reference
native: DDMatchFlightNumber
---

# `DDMatchFlightNumber`

**`DDMatchFlightNumber`** 表示文字里认出来的一个航班号。

[`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md) 的模式里写了 `'flightNumber'`，结果的 `flightNumber` 键是它的数组：文字里有几个，数组里就有几个。

**继承关系**：`EventTarget` → `NSObject` → [`DDMatch`](dd-match.md) → `DDMatchFlightNumber`

## 构造函数

不能用 `new` 创建。`new DDMatchFlightNumber()` 抛 `TypeError: Illegal constructor: DDMatchFlightNumber is created by the runtime, not by new`。

## 实例属性

还继承 [`DDMatch`](dd-match.md) 的 [`matchedString`](dd-match/matchedstring.md)：认出来的那段原文。

| 属性 | 说明 |
| --- | --- |
| [`airline`](dd-match-flight-number/airline.md) <small>只读</small> | 航空公司 |
| [`flightNumber`](dd-match-flight-number/flightnumber.md) <small>只读</small> | 航班号 |

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Flight UA 123.';
scratch.detectValuesForPatterns(['flightNumber']).then((found) => {
  const match = found.flightNumber === undefined ? undefined : found.flightNumber[0];
  console.log(match === undefined ? '没认出来' : match.airline);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**结果**：认出来时输出 `airline` 的值。

## 对应的 iOS API

| ObjC | JS |
| --- | --- |
| `DDMatchFlightNumber.airline` | `match.airline` |
| `DDMatchFlightNumber.flightNumber` | `match.flightNumber` |

## 参见

- [`DDMatch`](dd-match.md)
- [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md)
