---
type: reference
native: DDMatchShipmentTrackingNumber.trackingNumber
---

# `DDMatchShipmentTrackingNumber`: `trackingNumber` property

The **`trackingNumber`** property is the tracking number.

## Value

A string.

- Read-only; assigning to it throws `TypeError`.
- The tracking number.
- It never changes; there is no change event.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Tracking 1Z999AA10123456784.';
scratch.detectValuesForPatterns(['shipmentTrackingNumber']).then((found) => {
  const match = found.shipmentTrackingNumber === undefined ? undefined : found.shipmentTrackingNumber[0];
  console.log(match === undefined ? 'Not recognized' : match.trackingNumber);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**Result**: When it is recognized, prints the value of `trackingNumber`.

## Corresponding iOS API

`DDMatchShipmentTrackingNumber.trackingNumber`.

## See also

- [`DDMatchShipmentTrackingNumber`](../dd-match-shipment-tracking-number.md)
