---
type: reference
native: DDMatchCalendarEvent.endTimeZone
---

# `DDMatchCalendarEvent`：`endTimeZone` 属性

**`endTimeZone`** 属性是结束时间所在的时区，写法和 `startTimeZone` 一样。

## 值

字符串或 `null`。

- 只读。给它赋值抛 `TypeError`。
- 结束时间所在的时区，写法和 `startTimeZone` 一样。没有时是 `null`。
- 不会变，没有变化事件。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Meeting on July 4, 2027 at 3pm.';
scratch.detectValuesForPatterns(['calendarEvent']).then((found) => {
  const match = found.calendarEvent === undefined ? undefined : found.calendarEvent[0];
  console.log(match === undefined ? '没认出来' : match.endTimeZone);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**结果**：认出来时输出 `endTimeZone` 的值。

## 对应的 iOS API

`DDMatchCalendarEvent.endTimeZone`。ObjC 里是 `NSTimeZone`，这里是它的标识 `name`。

## 参见

- [`DDMatchCalendarEvent`](../dd-match-calendar-event.md)
