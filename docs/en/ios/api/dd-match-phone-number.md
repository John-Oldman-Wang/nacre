---
type: reference
native: DDMatchPhoneNumber
---

# `DDMatchPhoneNumber`

**`DDMatchPhoneNumber`** represents a phone number recognized in text.

When the patterns passed to [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md) include `'phoneNumber'`, the result's `phoneNumber` key is an array of these: one for each phone number in the text.

**Inheritance**: `EventTarget` → `NSObject` → [`DDMatch`](dd-match.md) → `DDMatchPhoneNumber`

## Constructor

Cannot be created with `new`. `new DDMatchPhoneNumber()` throws `TypeError: Illegal constructor: DDMatchPhoneNumber is created by the runtime, not by new`.

## Instance properties

Also inherits [`matchedString`](dd-match/matchedstring.md) from [`DDMatch`](dd-match.md): the recognized original text.

| Property | Description |
| --- | --- |
| [`phoneNumber`](dd-match-phone-number/phonenumber.md) <small>read-only</small> | The phone number, as written in the text |
| [`label`](dd-match-phone-number/label.md) <small>read-only</small> | The number's label, such as "mobile" or "work" written in the text |

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Call +1 408 555 0100.';
scratch.detectValuesForPatterns(['phoneNumber']).then((found) => {
  const match = found.phoneNumber === undefined ? undefined : found.phoneNumber[0];
  console.log(match === undefined ? 'Not recognized' : match.phoneNumber);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**Result**: When it is recognized, prints the value of `phoneNumber`.

## Corresponding iOS API

| ObjC | JS |
| --- | --- |
| `DDMatchPhoneNumber.phoneNumber` | `match.phoneNumber` |
| `DDMatchPhoneNumber.label` | `match.label` |

## See also

- [`DDMatch`](dd-match.md)
- [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md)
