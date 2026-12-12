---
type: reference
native: DDMatchShipmentTrackingNumber.trackingNumber
---

# `DDMatchShipmentTrackingNumber`：`trackingNumber` 属性

**`trackingNumber`** 属性是单号。

## 值

字符串。

- 只读。给它赋值抛 `TypeError`。
- 单号。
- 不会变，没有变化事件。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Tracking 1Z999AA10123456784.';
scratch.detectValuesForPatterns(['shipmentTrackingNumber']).then((found) => {
  const match = found.shipmentTrackingNumber === undefined ? undefined : found.shipmentTrackingNumber[0];
  console.log(match === undefined ? '没认出来' : match.trackingNumber);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**结果**：认出来时输出 `trackingNumber` 的值。

## 对应的 iOS API

`DDMatchShipmentTrackingNumber.trackingNumber`。

## 参见

- [`DDMatchShipmentTrackingNumber`](../dd-match-shipment-tracking-number.md)
