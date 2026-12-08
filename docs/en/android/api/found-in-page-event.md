---
type: reference
---

# `FoundInPageEvent`

**`FoundInPageEvent`** represents the result of one find in a web page: how many places were found, which one is current, and whether counting has finished.

The [`found-in-page`](web-contents/found-in-page-event.md) event of [`WebContents`](web-contents.md) is this class. A find is started with [`findInPage()`](web-contents/findinpage.md).

**Inheritance**: [`Event`](event.md) → `FoundInPageEvent`

## Constructor

[`FoundInPageEvent()`](found-in-page-event/constructor.md)

Creates a `FoundInPageEvent`; `requestId` must be given. The runtime creates one itself when it fires `found-in-page`; app code can use it to build an event object and fire it with [`dispatchEvent()`](event-target/dispatchevent.md) to try out a listener.

## Instance properties

Also inherits the properties of [`Event`](event.md); the most commonly used are `type` and `target`. The properties below are read-only; assigning to them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`requestId`](found-in-page-event/requestid.md) <small>read-only</small> | Which `findInPage()` call this is the result of |
| [`activeMatchOrdinal`](found-in-page-event/activematchordinal.md) <small>read-only</small> | Which match is current, counted from 1; `0` when nothing was found |
| [`matches`](found-in-page-event/matches.md) <small>read-only</small> | How many places were found |
| [`finalUpdate`](found-in-page-event/finalupdate.md) <small>read-only</small> | Whether counting has finished |

These properties live on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't include them, so read them one by one. See [Events with fields](event.md#events-with-fields).

## Events that use this class

| Object | Events |
| --- | --- |
| [`WebContents`](web-contents.md) | [`found-in-page`](web-contents/found-in-page-event.md) |

It can't be canceled.

## Examples

```js
/** @param {WebContents} contents */
function logFind(contents) {
  contents.addEventListener('found-in-page', (e) => {
    console.log(e instanceof FoundInPageEvent, e.requestId, e.activeMatchOrdinal, e.matches, e.finalUpdate);
  });
  contents.findInPage('apple');
}
```

**Effect**: Calling `logFind()` on a web page that says `apple banana Apple cherry apple`, the last line the console prints is `true`, the request id, and `1 3 true`. Before counting finishes it may first print a few lines whose `finalUpdate` is `false`.

## Corresponding Android API

There is no corresponding Java class. `activeMatchOrdinal`, `matches`, and `finalUpdate` come from the three arguments of `WebView.FindListener.onFindResultReceived()`; `requestId` is added by the runtime, and Java has none.

## See also

- [`found-in-page`](web-contents/found-in-page-event.md): when it is fired
- [`findInPage()`](web-contents/findinpage.md)
- [`WebContents`](web-contents.md)
