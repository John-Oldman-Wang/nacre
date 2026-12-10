---
type: reference
native: DDMatchEmailAddress.emailAddress
---

# `DDMatchEmailAddress`: `emailAddress` property

The **`emailAddress`** property is the email address.

## Value

A string.

- Read-only; assigning to it throws `TypeError`.
- The email address, such as `'someone@example.com'`.
- It never changes; there is no change event.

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

`DDMatchEmailAddress.emailAddress`.

## See also

- [`DDMatchEmailAddress`](../dd-match-email-address.md)
