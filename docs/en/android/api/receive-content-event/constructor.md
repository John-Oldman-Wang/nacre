---
type: reference
---

# `ReceiveContentEvent()` constructor

The **`ReceiveContentEvent()`** constructor creates a [`ReceiveContentEvent`](../receive-content-event.md).

It exists only from Android 12. On Android 11 there is no global named `ReceiveContentEvent`, and writing it throws a `ReferenceError`; check `typeof ReceiveContentEvent !== 'undefined'` before using it.

## Syntax

```
new ReceiveContentEvent(type, { clip, source })
new ReceiveContentEvent(type, { clip, source, isPlainTextRequested, linkUri, cancelable })
```

### Parameters

**`type`**

The event name, converted to a string with `String()`. The runtime dispatches `'receivecontent'`.

**`options.clip`**

Required. Corresponds to [`clip`](clip.md), and is also the initial value of [`remaining`](remaining.md). A [`ClipData`](../clip-data.md), put into the event object as it is, not copied.

**`options.source`**

Required. Corresponds to [`source`](source.md). Converted to a string with `String()`; it must be one of the six names: `'app'`, `'clipboard'`, `'inputMethod'`, `'dragAndDrop'`, `'autofill'`, `'processText'`.

**`options.isPlainTextRequested`**

Optional. Corresponds to [`isPlainTextRequested`](isplaintextrequested.md). Converted by truthiness (`Boolean()`). Defaults to `false`.

**`options.linkUri`**

Optional. Corresponds to [`linkUri`](linkuri.md). Converted to a string with `String()`; `null` stays `null`. Defaults to `null`.

**`options.cancelable`**

Optional, a boolean, converted by truthiness. Defaults to `false`.

### Return value

The new `ReceiveContentEvent`.

### Exceptions

**`TypeError`**

- The event name is missing: `Failed to construct 'ReceiveContentEvent': 1 argument required, but only 0 present.`
- `clip` isn't given, or the whole options is `null` or `undefined`: `Failed to construct 'ReceiveContentEvent': required member clip is undefined.`
- `source` isn't given: `Failed to construct 'ReceiveContentEvent': required member source is undefined.`
- `clip` isn't a `ClipData`: for example `ReceiveContentEvent: init.clip must be a ClipData, got "hello"`.
- `source` isn't one of the six names: for example `ReceiveContentEvent: init.source has no value "keyboard"; expected one of: app / clipboard / inputMethod / dragAndDrop / autofill / processText`.
- Called as a function, without `new`.

## Description

An event you dispatch yourself only runs the listeners: the value a listener writes to `remaining` stays on the event object and isn't handed to the view; the view's content doesn't change.

## Examples

```js
if (typeof ReceiveContentEvent !== 'undefined') {
  const clip = new ClipData({ items: [{ text: 'hello' }] });
  const event = new ReceiveContentEvent('receivecontent', { clip, source: 'app' });
  console.log(event.remaining === event.clip, event.isPlainTextRequested, event.linkUri, event.cancelable);
}
```

**Result**: From Android 12, the console prints `true false null false`.

## Corresponding Android API

There is no corresponding Java constructor. Java builds a `ContentInfo` with `new ContentInfo.Builder(clip, source)` and passes it to [`performReceiveContent()`](../view/performreceivecontent.md); what corresponds here is that method's options.

## See also

- [`ReceiveContentEvent`](../receive-content-event.md)
- [`dispatchEvent()`](../event-target/dispatchevent.md): dispatch an event you created yourself
