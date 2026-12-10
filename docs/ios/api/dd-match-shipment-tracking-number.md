---
type: reference
native: DDMatchShipmentTrackingNumber
---

# `DDMatchShipmentTrackingNumber`

**`DDMatchShipmentTrackingNumber`** 表示文字里认出来的一个快递单号。

[`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md) 的模式里写了 `'shipmentTrackingNumber'`，结果的 `shipmentTrackingNumber` 键是它的数组：文字里有几个，数组里就有几个。

**继承关系**：`EventTarget` → `NSObject` → [`DDMatch`](dd-match.md) → `DDMatchShipmentTrackingNumber`

## 构造函数

不能用 `new` 创建。`new DDMatchShipmentTrackingNumber()` 抛 `TypeError: Illegal constructor: DDMatchShipmentTrackingNumber is created by the runtime, not by new`。

## 实例属性

还继承 [`DDMatch`](dd-match.md) 的 [`matchedString`](dd-match/matchedstring.md)：认出来的那段原文。

| 属性 | 说明 |
| --- | --- |
| [`carrier`](dd-match-shipment-tracking-number/carrier.md) <small>只读</small> | 快递公司 |
| [`trackingNumber`](dd-match-shipment-tracking-number/trackingnumber.md) <small>只读</small> | 单号 |

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Tracking 1Z999AA10123456784.';
scratch.detectValuesForPatterns(['shipmentTrackingNumber']).then((found) => {
  const match = found.shipmentTrackingNumber === undefined ? undefined : found.shipmentTrackingNumber[0];
  console.log(match === undefined ? '没认出来' : match.carrier);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**结果**：认出来时输出 `carrier` 的值。

## 对应的 iOS API

| ObjC | JS |
| --- | --- |
| `DDMatchShipmentTrackingNumber.carrier` | `match.carrier` |
| `DDMatchShipmentTrackingNumber.trackingNumber` | `match.trackingNumber` |

## 参见

- [`DDMatch`](dd-match.md)
- [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md)
