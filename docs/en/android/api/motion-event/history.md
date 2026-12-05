---
type: reference
native: "android.view.MotionEvent#getHistorySize"
---

# `MotionEvent`: `history` property

The read-only **`history`** property holds the samples accumulated after the previous event and before this one. When a finger moves, the screen samples more often than the runtime dispatches `touchmove`, and the positions in between are put here.

## Value

A frozen array, earliest first. Each item is a sample:

| Field | Description |
| --- | --- |
| `eventTime` | The time of this sample, in milliseconds, on the same clock as `performance.now()` |
| `pointers` | The position of each finger at that time, in the same order as the [`pointers`](pointers.md) of this event. Each item has `x`, `y`, `pressure`, `size`, `touchMajor`, `touchMinor`, `toolMajor`, `toolMinor` and `orientation`, with the same meanings as the fields of the same name in `pointers` |

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- A finger in a sample has no `id`, `screenX`, `screenY` or `toolType`: the same index is the same finger in `pointers`.
- When no samples have accumulated, it is `[]`.
- When created with [`new MotionEvent()`](constructor.md) without it, it is `[]`.

On a Pixel 6 (Android 17), a 305-millisecond swipe received 27 `touchmove` events, each carrying `history`.

## Examples

When drawing the line a finger has traveled, draw the points in `history` first and then the point of this event, so the line has no gaps:

```js
const canvas = new View();
/** @type {{ x: number, y: number }[]} */
const points = [];
canvas.addEventListener('touchmove', (e) => {
  for (const sample of e.history) {
    points.push({ x: sample.pointers[0].x, y: sample.pointers[0].y });
  }
  points.push({ x: e.pointers[0].x, y: e.pointers[0].y });
  console.log('Recorded', points.length, 'points in total');
});
```

**Effect**: After `canvas` is put in an activity, while a finger moves on it, `points` records every sample point the finger passes through, in chronological order.

The [`addMovement()`](../velocity-tracker/addmovement.md) of a [`VelocityTracker`](../velocity-tracker.md) includes the samples in `history` when computing velocity, so you don't need to take them apart when handing an event to it.

## Corresponding Android API

`MotionEvent.getHistorySize()` and `getHistoricalX(i, h)`, `getHistoricalY(i, h)`, `getHistoricalEventTime(h)` and so on. `event.getHistoricalX(i, h)` is written `event.history[h].pointers[i].x`, in dp.

## See also

- [`pointers`](pointers.md)
- [`touchmove`](../view/touchmove-event.md)
