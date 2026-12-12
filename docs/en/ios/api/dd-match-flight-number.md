---
type: reference
native: DDMatchFlightNumber
---

# `DDMatchFlightNumber`

**`DDMatchFlightNumber`** represents a flight number recognized in text.

When the patterns passed to [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md) include `'flightNumber'`, the result's `flightNumber` key is an array of these: one for each flight number in the text.

**Inheritance**: `EventTarget` → `NSObject` → [`DDMatch`](dd-match.md) → `DDMatchFlightNumber`

## Constructor

Cannot be created with `new`. `new DDMatchFlightNumber()` throws `TypeError: Illegal constructor: DDMatchFlightNumber is created by the runtime, not by new`.

## Instance properties

Also inherits [`matchedString`](dd-match/matchedstring.md) from [`DDMatch`](dd-match.md): the recognized original text.

| Property | Description |
| --- | --- |
| [`airline`](dd-match-flight-number/airline.md) <small>read-only</small> | The airline |
| [`flightNumber`](dd-match-flight-number/flightnumber.md) <small>read-only</small> | The flight number |

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Flight UA 123.';
scratch.detectValuesForPatterns(['flightNumber']).then((found) => {
  const match = found.flightNumber === undefined ? undefined : found.flightNumber[0];
  console.log(match === undefined ? 'Not recognized' : match.airline);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**Result**: When it is recognized, prints the value of `airline`.

## Corresponding iOS API

| ObjC | JS |
| --- | --- |
| `DDMatchFlightNumber.airline` | `match.airline` |
| `DDMatchFlightNumber.flightNumber` | `match.flightNumber` |

## See also

- [`DDMatch`](dd-match.md)
- [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md)
