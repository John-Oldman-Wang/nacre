---
type: reference
native: DDMatchShipmentTrackingNumber.carrier
---

# `DDMatchShipmentTrackingNumber`: `carrier` property

The **`carrier`** property is the shipping carrier.

## Value

A string.

- Read-only; assigning to it throws `TypeError`.
- The shipping carrier.
- It never changes; there is no change event.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Tracking 1Z999AA10123456784.';
scratch.detectValuesForPatterns(['shipmentTrackingNumber']).then((found) => {
  const match = found.shipmentTrackingNumber === undefined ? undefined : found.shipmentTrackingNumber[0];
  console.log(match === undefined ? 'Not recognized' : match.carrier);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**Result**: When it is recognized, prints the value of `carrier`.

## Corresponding iOS API

`DDMatchShipmentTrackingNumber.carrier`.

## See also

- [`DDMatchShipmentTrackingNumber`](../dd-match-shipment-tracking-number.md)
