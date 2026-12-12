---
type: reference
native: DDMatchCalendarEvent.startDate
---

# `DDMatchCalendarEvent`: `startDate` property

The **`startDate`** property is the moment it starts.

## Value

A `Date` or `null`.

- Read-only; assigning to it throws `TypeError`.
- The moment it starts. When the text has no start time, it is `null`.
- Every read gives a new `Date`; changing it does not affect the recognized result.
- It never changes; there is no change event.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Meeting on July 4, 2027 at 3pm.';
scratch.detectValuesForPatterns(['calendarEvent']).then((found) => {
  const match = found.calendarEvent === undefined ? undefined : found.calendarEvent[0];
  console.log(match === undefined ? 'Not recognized' : match.startDate);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**Result**: When it is recognized, prints the value of `startDate`.

## Corresponding iOS API

`DDMatchCalendarEvent.startDate`. In ObjC it is an `NSDate`; here it is a `Date`.

## See also

- [`DDMatchCalendarEvent`](../dd-match-calendar-event.md)
