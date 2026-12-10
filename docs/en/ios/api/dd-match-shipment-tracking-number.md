---
type: reference
native: DDMatchShipmentTrackingNumber
---

# `DDMatchShipmentTrackingNumber`

**`DDMatchShipmentTrackingNumber`** represents a shipment tracking number recognized in text.

When the patterns passed to [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md) include `'shipmentTrackingNumber'`, the result's `shipmentTrackingNumber` key is an array of these: one for each tracking number in the text.

**Inheritance**: `EventTarget` → `NSObject` → [`DDMatch`](dd-match.md) → `DDMatchShipmentTrackingNumber`

## Constructor

Cannot be created with `new`. `new DDMatchShipmentTrackingNumber()` throws `TypeError: Illegal constructor: DDMatchShipmentTrackingNumber is created by the runtime, not by new`.

## Instance properties

Also inherits [`matchedString`](dd-match/matchedstring.md) from [`DDMatch`](dd-match.md): the recognized original text.

| Property | Description |
| --- | --- |
| [`carrier`](dd-match-shipment-tracking-number/carrier.md) <small>read-only</small> | The shipping carrier |
| [`trackingNumber`](dd-match-shipment-tracking-number/trackingnumber.md) <small>read-only</small> | The tracking number |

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

| ObjC | JS |
| --- | --- |
| `DDMatchShipmentTrackingNumber.carrier` | `match.carrier` |
| `DDMatchShipmentTrackingNumber.trackingNumber` | `match.trackingNumber` |

## See also

- [`DDMatch`](dd-match.md)
- [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md)
