---
type: reference
native: DDMatchCalendarEvent.endDate
---

# `DDMatchCalendarEvent`: `endDate` property

The **`endDate`** property is the moment it ends.

## Value

A `Date` or `null`.

- Read-only; assigning to it throws `TypeError`.
- The moment it ends. When the text has only one time and no end time, it is `null`.
- Every read gives a new `Date`; changing it does not affect the recognized result.
- It never changes; there is no change event.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Meeting on July 4, 2027 at 3pm.';
scratch.detectValuesForPatterns(['calendarEvent']).then((found) => {
  const match = found.calendarEvent === undefined ? undefined : found.calendarEvent[0];
  console.log(match === undefined ? 'Not recognized' : match.endDate);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**Result**: When it is recognized, prints the value of `endDate`.

## Corresponding iOS API

`DDMatchCalendarEvent.endDate`. In ObjC it is an `NSDate`; here it is a `Date`.

## See also

- [`DDMatchCalendarEvent`](../dd-match-calendar-event.md)
