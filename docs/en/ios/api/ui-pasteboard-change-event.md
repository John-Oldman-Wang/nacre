---
type: reference
native: UIPasteboardChangedNotification
---

# `UIPasteboardChangeEvent`

**`UIPasteboardChangeEvent`** represents a change to a clipboard's content: which types this change added and which it removed.

The [`change`](ui-pasteboard/change-event.md) event of [`UIPasteboard`](ui-pasteboard.md) is this class.

**Inheritance**: [`Event`](event.md) → `UIPasteboardChangeEvent`

## Constructor

[`UIPasteboardChangeEvent()`](ui-pasteboard-change-event/constructor.md)

Creates a `UIPasteboardChangeEvent`. The runtime creates one itself when it fires the `change` event; app code can use it to build an event object and fire it with [`dispatchEvent()`](event-target/dispatchevent.md) to try out a listener.

## Instance properties

Also inherits the properties of [`Event`](event.md); the most commonly used are `type` and `target`. The properties below are read-only; assigning to them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`typesAdded`](ui-pasteboard-change-event/typesadded.md) <small>read-only</small> | The type identifiers this change added |
| [`typesRemoved`](ui-pasteboard-change-event/typesremoved.md) <small>read-only</small> | The type identifiers this change removed |

These properties live on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't include them, so read them one by one. See [Events with fields](event.md#events-with-fields).

## Events that use this class

| Object | Events |
| --- | --- |
| [`UIPasteboard`](ui-pasteboard.md) | [`change`](ui-pasteboard/change-event.md) |

It can't be canceled: `cancelable` is `false`, and `preventDefault()` has no effect.

## Examples

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.addEventListener('change', (e) => {
  console.log(e instanceof UIPasteboardChangeEvent, e.typesAdded);
});
scratch.string = 'watched';
```

**Effect**: A little later, prints `true` and the added types, which include `public.utf8-plain-text`.

## Corresponding iOS API

| ObjC | JS |
| --- | --- |
| `UIPasteboardChangedNotification` | The `change` event |
| `userInfo[UIPasteboardChangedTypesAddedKey]` | `event.typesAdded` |
| `userInfo[UIPasteboardChangedTypesRemovedKey]` | `event.typesRemoved` |

## See also

- [`change`](ui-pasteboard/change-event.md): when it is fired
- [Items and types](ui-pasteboard.md#items-and-types): what a type identifier is
