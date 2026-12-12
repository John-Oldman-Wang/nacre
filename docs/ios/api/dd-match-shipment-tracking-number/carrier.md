---
type: reference
native: DDMatchShipmentTrackingNumber.carrier
---

# `DDMatchShipmentTrackingNumber`：`carrier` 属性

**`carrier`** 属性是快递公司。

## 值

字符串。

- 只读。给它赋值抛 `TypeError`。
- 快递公司。
- 不会变，没有变化事件。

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

`DDMatchShipmentTrackingNumber.carrier`。

## 参见

- [`DDMatchShipmentTrackingNumber`](../dd-match-shipment-tracking-number.md)
