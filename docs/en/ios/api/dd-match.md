---
type: reference
native: DDMatch
---

# `DDMatch`

**`DDMatch`** represents one thing the system recognized in a piece of text: a link, a phone number, an address, a date, and so on.

They are given by [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md) of [`UIPasteboard`](ui-pasteboard.md). `DDMatch` itself has only the recognized original text, [`matchedString`](dd-match/matchedstring.md); what was recognized depends on which subclass it is, and the subclass has the parts already broken out.

**Inheritance**: `EventTarget` → `NSObject` → `DDMatch`

## Constructor

Cannot be created with `new`, and neither can its subclasses. `new DDMatch()` throws `TypeError: Illegal constructor: DDMatch is created by the runtime, not by new`. Get instances from the result of [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md).

## Instance properties

Also inherits the properties of `NSObject`.

| Property | Description |
| --- | --- |
| [`matchedString`](dd-match/matchedstring.md) <small>read-only</small> | The recognized original text |

## Subclasses

| Class | What it is |
| --- | --- |
| [`DDMatchLink`](dd-match-link.md) | A link recognized in text |
| [`DDMatchPhoneNumber`](dd-match-phone-number.md) | A phone number recognized in text |
| [`DDMatchEmailAddress`](dd-match-email-address.md) | An email address recognized in text |
| [`DDMatchPostalAddress`](dd-match-postal-address.md) | A postal address recognized in text |
| [`DDMatchCalendarEvent`](dd-match-calendar-event.md) | A date, a time, or a period of time recognized in text |
| [`DDMatchShipmentTrackingNumber`](dd-match-shipment-tracking-number.md) | A shipment tracking number recognized in text |
| [`DDMatchFlightNumber`](dd-match-flight-number.md) | A flight number recognized in text |
| [`DDMatchMoneyAmount`](dd-match-money-amount.md) | An amount of money recognized in text |

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Visit https://example.com/x or mail someone@example.com.';
scratch.detectValuesForPatterns(['link', 'emailAddress']).then((found) => {
  for (const match of [...(found.link ?? []), ...(found.emailAddress ?? [])]) {
    console.log(match.constructor.name, match.matchedString);
  }
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**Result**: Prints two lines: `DDMatchLink https://example.com/x` and `DDMatchEmailAddress someone@example.com`.

## Corresponding iOS API

`DDMatch`, in the DataDetection framework. The subclasses have the same names as in ObjC.

## See also

- [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md): recognizes them in the clipboard's text
