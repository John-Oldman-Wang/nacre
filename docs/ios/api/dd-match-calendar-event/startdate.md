---
type: reference
native: DDMatchCalendarEvent.startDate
---

# `DDMatchCalendarEvent`：`startDate` 属性

**`startDate`** 属性是开始的时刻。

## 值

`Date` 或 `null`。

- 只读。给它赋值抛 `TypeError`。
- 开始的时刻。文字里没有开始时间时是 `null`。
- 每次读得到一个新的 `Date`，改它不影响认出来的结果。
- 不会变，没有变化事件。

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Meeting on July 4, 2027 at 3pm.';
scratch.detectValuesForPatterns(['calendarEvent']).then((found) => {
  const match = found.calendarEvent === undefined ? undefined : found.calendarEvent[0];
  console.log(match === undefined ? '没认出来' : match.startDate);
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**结果**：认出来时输出 `startDate` 的值。

## 对应的 iOS API

`DDMatchCalendarEvent.startDate`。ObjC 里是 `NSDate`，这里是 `Date`。

## 参见

- [`DDMatchCalendarEvent`](../dd-match-calendar-event.md)
