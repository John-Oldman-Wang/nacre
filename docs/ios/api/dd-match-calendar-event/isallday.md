---
type: reference
native: DDMatchCalendarEvent.allDay
---

# `DDMatchCalendarEvent`：`isAllDay` 属性

**`isAllDay`** 属性表示是不是全天的事。

## 值

布尔。

- 只读。给它赋值抛 `TypeError`。
- 是不是全天的事。`true`：文字里只有日期，没有具体的时刻。`false`：有具体的时刻。
- 不会变，没有变化事件。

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

`DDMatchCalendarEvent.allDay`，ObjC 里读它的方法是 `isAllDay`。

## 参见

- [`DDMatchCalendarEvent`](../dd-match-calendar-event.md)
