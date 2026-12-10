---
type: reference
native: DDMatchCalendarEvent
---

# `DDMatchCalendarEvent`

**`DDMatchCalendarEvent`** represents a date, a time, or a period of time recognized in text.

When the patterns passed to [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md) include `'calendarEvent'`, the result's `calendarEvent` key is an array of these: one for each date or time in the text.

**Inheritance**: `EventTarget` → `NSObject` → [`DDMatch`](dd-match.md) → `DDMatchCalendarEvent`

## Constructor

Cannot be created with `new`. `new DDMatchCalendarEvent()` throws `TypeError: Illegal constructor: DDMatchCalendarEvent is created by the runtime, not by new`.

## Instance properties

Also inherits [`matchedString`](dd-match/matchedstring.md) from [`DDMatch`](dd-match.md): the recognized original text.

| Property | Description |
| --- | --- |
| [`isAllDay`](dd-match-calendar-event/isallday.md) <small>read-only</small> | Whether it is an all-day event |
| [`startDate`](dd-match-calendar-event/startdate.md) <small>read-only</small> | The moment it starts |
| [`startTimeZone`](dd-match-calendar-event/starttimezone.md) <small>read-only</small> | The time zone of the start time, as a time zone identifier such as `'America/Los_Angeles'` |
| [`endDate`](dd-match-calendar-event/enddate.md) <small>read-only</small> | The moment it ends |
| [`endTimeZone`](dd-match-calendar-event/endtimezone.md) <small>read-only</small> | The time zone of the end time, written the same way as `startTimeZone` |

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

| ObjC | JS |
| --- | --- |
| `DDMatchCalendarEvent.allDay` | `match.isAllDay` |
| `DDMatchCalendarEvent.startDate` | `match.startDate` |
| `DDMatchCalendarEvent.startTimeZone` | `match.startTimeZone` |
| `DDMatchCalendarEvent.endDate` | `match.endDate` |
| `DDMatchCalendarEvent.endTimeZone` | `match.endTimeZone` |

## See also

- [`DDMatch`](dd-match.md)
- [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md)
