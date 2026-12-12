---
type: reference
native: DDMatchCalendarEvent.allDay
---

# `DDMatchCalendarEvent`: `isAllDay` property

The **`isAllDay`** property tells whether it is an all-day event.

## Value

A boolean.

- Read-only; assigning to it throws `TypeError`.
- Whether it is an all-day event. `true`: the text has only a date, with no specific time. `false`: it has a specific time.
- It never changes; there is no change event.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Meeting on July 4, 2027 at 3pm.';
scratch.detectValuesForPatterns(['calendarEvent']).then((found) => {
  const match = found.calendarEvent === undefined ? undefined : found.calendarEvent[0];
  console.log(match === undefined ? 'Not recognized' : match.isAllDay);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**Result**: When it is recognized, prints the value of `isAllDay`.

## Corresponding iOS API

`DDMatchCalendarEvent.allDay`; in ObjC the method that reads it is `isAllDay`.

## See also

- [`DDMatchCalendarEvent`](../dd-match-calendar-event.md)
