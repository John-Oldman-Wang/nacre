---
type: reference
native: "-[UIPasteboard detectPatternsForPatterns:completionHandler:]"
---

# `UIPasteboard`: `detectPatternsForPatterns()` method

The **`detectPatternsForPatterns()`** method tells whether the text on the clipboard looks like a URL, a number, a phone number, and so on. It only reports which patterns it looks like; it does not fetch the content and does not show a system prompt.

## Syntax

```
detectPatternsForPatterns(patterns)
detectPatternsForPatterns(patterns, { inItemSet })
```

### Parameters

**`patterns`**

An array of the names of the patterns to check. The patterns you can use:

| Pattern | What it recognizes |
| --- | --- |
| `'probableWebURL'` | Looks like a URL, such as `https://www.apple.com/` |
| `'probableWebSearch'` | Looks like words meant to be searched for |
| `'number'` | A number, such as `42` |
| `'link'` | The text contains a link |
| `'phoneNumber'` | The text contains a phone number |
| `'emailAddress'` | The text contains an email address |
| `'postalAddress'` | The text contains a postal address |
| `'calendarEvent'` | The text contains a date and time |
| `'shipmentTrackingNumber'` | The text contains a shipment tracking number |
| `'flightNumber'` | The text contains a flight number |
| `'moneyAmount'` | The text contains an amount of money |

The empty array `[]` is also allowed; the result is an empty array.

**`options.inItemSet`**

An array of item indexes, or `null`, optional.

- Omitted: only the first item is covered, and the result is one array.
- An array, such as `[0, 1]`: these items are covered, and the result has one array per item.
- `null`: all items are covered, and the result has one array per item.

### Return value

A `Promise`.

- Without `inItemSet`: fulfills with an array of pattern names, the ones in `patterns` that were recognized, sorted by name. When the text looks like none of them, it is an empty array.
- With `inItemSet`: fulfills with an array of arrays, one per item, in the order of the indexes.
- When the system fails to check, it rejects with an `NSError` (for example, calling it on an app-created pasteboard instead of [`generalPasteboard`](generalpasteboard.md) fails with `"The pasteboard name … is not valid."`).

### Exceptions

The following are thrown on the calling line; they do not become a rejected Promise:

**`TypeError`**

- `patterns` is not an array: `detectPatternsForPatterns: patterns must be an array of pattern names, got "number"`.
- An unrecognized pattern name: `pattern has no value "url"; expected one of: probableWebURL / probableWebSearch / number / link / phoneNumber / emailAddress / postalAddress / calendarEvent / shipmentTrackingNumber / flightNumber / moneyAmount`.
- `inItemSet` is invalid; the messages are the same as for [`valuesForPasteboardType()`](valuesforpasteboardtype.md#exceptions).

**`RangeError`**

- An index is out of range: `item index 5 is out of range: the pasteboard has 2 items`.

## Description

- It does not fetch the content, so it does not show the [system prompt](../ui-pasteboard.md#the-system-prompt-when-reading). You can call it when the app returns to the foreground to decide whether to show a button such as "Open the link on the clipboard", and read the content only after the user taps it.
- Pattern detection is only supported on [`generalPasteboard`](generalpasteboard.md); calling it on a named pasteboard created by the app rejects with `NSError`.
- To get the recognized values (which URL, which phone number), use [`detectValuesForPatterns()`](detectvaluesforpatterns.md), which fetches the content.

## Examples

```js
const pasteboard = UIPasteboard.generalPasteboard;
pasteboard.detectPatternsForPatterns(['probableWebURL', 'number']).then((found) => {
  console.log(found);
});
```

**Result**: Prints an array such as `["probableWebURL"]` when the clipboard text looks like a URL (without fetching the content).
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**Result**: Prints `["probableWebURL"]`.

## Corresponding iOS API

`-[UIPasteboard detectPatternsForPatterns:completionHandler:]` and `-[UIPasteboard detectPatternsForPatterns:inItemSet:completionHandler:]`; which one is used depends on whether `inItemSet` is passed. The `UIPasteboardDetectionPattern` constants drop their prefix and start with a lowercase letter, and `NSSet` is written as an array. The callback is replaced by a Promise.

## See also

- [`detectValuesForPatterns()`](detectvaluesforpatterns.md): fetches the recognized values
- [Check whether the clipboard holds a URL without a prompt](../../guides/clipboard.md#open-a-link-from-the-clipboard)
