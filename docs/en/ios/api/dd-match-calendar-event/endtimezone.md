---
type: reference
native: DDMatchCalendarEvent.endTimeZone
---

# `DDMatchCalendarEvent`: `endTimeZone` property

The **`endTimeZone`** property is the time zone of the end time, written the same way as `startTimeZone`.

## Value

A string or `null`.

- Read-only; assigning to it throws `TypeError`.
- The time zone of the end time, written the same way as `startTimeZone`. When there is none, it is `null`.
- It never changes; there is no change event.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Meeting on July 4, 2027 at 3pm.';
scratch.detectValuesForPatterns(['calendarEvent']).then((found) => {
  const match = found.calendarEvent === undefined ? undefined : found.calendarEvent[0];
  console.log(match === undefined ? 'Not recognized' : match.endTimeZone);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**Result**: When it is recognized, prints the value of `endTimeZone`.

## Corresponding iOS API

`DDMatchCalendarEvent.endTimeZone`. In ObjC it is an `NSTimeZone`; here it is its identifier, `name`.

## See also

- [`DDMatchCalendarEvent`](../dd-match-calendar-event.md)
