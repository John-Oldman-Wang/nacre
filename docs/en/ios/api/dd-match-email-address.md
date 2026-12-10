---
type: reference
native: DDMatchEmailAddress
---

# `DDMatchEmailAddress`

**`DDMatchEmailAddress`** represents an email address recognized in text.

When the patterns passed to [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md) include `'emailAddress'`, the result's `emailAddress` key is an array of these: one for each email address in the text.

**Inheritance**: `EventTarget` → `NSObject` → [`DDMatch`](dd-match.md) → `DDMatchEmailAddress`

## Constructor

Cannot be created with `new`. `new DDMatchEmailAddress()` throws `TypeError: Illegal constructor: DDMatchEmailAddress is created by the runtime, not by new`.

## Instance properties

Also inherits [`matchedString`](dd-match/matchedstring.md) from [`DDMatch`](dd-match.md): the recognized original text.

| Property | Description |
| --- | --- |
| [`emailAddress`](dd-match-email-address/emailaddress.md) <small>read-only</small> | The email address, such as `'someone@example.com'` |
| [`label`](dd-match-email-address/label.md) <small>read-only</small> | The address's label |

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Mail someone@example.com.';
scratch.detectValuesForPatterns(['emailAddress']).then((found) => {
  const match = found.emailAddress === undefined ? undefined : found.emailAddress[0];
  console.log(match === undefined ? 'Not recognized' : match.emailAddress);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**Result**: Prints `someone@example.com`.

## Corresponding iOS API

| ObjC | JS |
| --- | --- |
| `DDMatchEmailAddress.emailAddress` | `match.emailAddress` |
| `DDMatchEmailAddress.label` | `match.label` |

## See also

- [`DDMatch`](dd-match.md)
- [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md)
