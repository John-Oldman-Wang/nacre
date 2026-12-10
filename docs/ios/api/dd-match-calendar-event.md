---
type: reference
native: DDMatchCalendarEvent
---

# `DDMatchCalendarEvent`

**`DDMatchCalendarEvent`** 表示文字里认出来的一个日期、时间或者一段时间。

[`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md) 的模式里写了 `'calendarEvent'`，结果的 `calendarEvent` 键是它的数组：文字里有几个，数组里就有几个。

**继承关系**：`EventTarget` → `NSObject` → [`DDMatch`](dd-match.md) → `DDMatchCalendarEvent`

## 构造函数

不能用 `new` 创建。`new DDMatchCalendarEvent()` 抛 `TypeError: Illegal constructor: DDMatchCalendarEvent is created by the runtime, not by new`。

## 实例属性

还继承 [`DDMatch`](dd-match.md) 的 [`matchedString`](dd-match/matchedstring.md)：认出来的那段原文。

| 属性 | 说明 |
| --- | --- |
| [`isAllDay`](dd-match-calendar-event/isallday.md) <small>只读</small> | 是不是全天的事 |
| [`startDate`](dd-match-calendar-event/startdate.md) <small>只读</small> | 开始的时刻 |
| [`startTimeZone`](dd-match-calendar-event/starttimezone.md) <small>只读</small> | 开始时间所在的时区，是时区的标识，比如 `'America/Los_Angeles'` |
| [`endDate`](dd-match-calendar-event/enddate.md) <small>只读</small> | 结束的时刻 |
| [`endTimeZone`](dd-match-calendar-event/endtimezone.md) <small>只读</small> | 结束时间所在的时区，写法和 `startTimeZone` 一样 |

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Meeting on July 4, 2027 at 3pm.';
scratch.detectValuesForPatterns(['calendarEvent']).then((found) => {
  const match = found.calendarEvent === undefined ? undefined : found.calendarEvent[0];
  console.log(match === undefined ? '没认出来' : match.isAllDay);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**结果**：认出来时输出 `isAllDay` 的值。

## 对应的 iOS API

| ObjC | JS |
| --- | --- |
| `DDMatchCalendarEvent.allDay` | `match.isAllDay` |
| `DDMatchCalendarEvent.startDate` | `match.startDate` |
| `DDMatchCalendarEvent.startTimeZone` | `match.startTimeZone` |
| `DDMatchCalendarEvent.endDate` | `match.endDate` |
| `DDMatchCalendarEvent.endTimeZone` | `match.endTimeZone` |

## 参见

- [`DDMatch`](dd-match.md)
- [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md)
