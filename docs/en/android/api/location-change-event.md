---
type: reference
native: android.location.LocationListener
---

# `LocationChangeEvent`

**`LocationChangeEvent`** represents a location provider sending new positions: which provider ([`provider`](location-change-event/provider.md)) and which positions ([`locations`](location-change-event/locations.md)).

[`LocationManager`](location-manager.md)'s [`locationchange`](location-manager/locationchange-event.md) event is this class. Positions are asked for with [`requestLocationUpdates()`](location-manager/requestlocationupdates.md).

**Inheritance**: [`Event`](event.md) → `LocationChangeEvent`

## Constructor

[`LocationChangeEvent()`](location-change-event/constructor.md)

Creates a `LocationChangeEvent`; `provider` must be given. The runtime creates one itself when it dispatches `locationchange`; app code can use it to build an event object and dispatch it with [`dispatchEvent()`](event-target/dispatchevent.md) to try out a listener without positioning.

## Instance properties

Also inherits the properties of [`Event`](event.md); the most commonly used are `type` and `target`. The properties below are read-only; assigning to them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`provider`](location-change-event/provider.md) <small>read-only</small> | Which location provider sent them, such as `'gps'` |
| [`locations`](location-change-event/locations.md) <small>read-only</small> | The positions sent, an array of [`ALocation`](a-location.md), oldest first |

These properties live on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't include them, so read them one by one. See [Events with fields](event.md#events-with-fields).

## Events that use this class

| Object | Event |
| --- | --- |
| [`LocationManager`](location-manager.md) | [`locationchange`](location-manager/locationchange-event.md) |

It can't be canceled.

## Examples

```js
const manager = application.locationManager;
manager.addEventListener('locationchange', (e) => {
  const newest = e.locations[e.locations.length - 1];
  console.log(e instanceof LocationChangeEvent, e.provider, e.locations.length, newest.latitude);
});
manager.requestLocationUpdates(LocationManager.GPS_PROVIDER, { interval: 1000 });
```

**Effect**: Once the app has the precise location permission, each time positions arrive the console prints one line: `true`, `gps`, how many positions were sent this time, and the latitude of the newest.

## Corresponding Android API

There is no corresponding Java class. Java's `LocationListener.onLocationChanged(Location)` and `onLocationChanged(List<Location>)` are this event in JS: `locations` is the positions sent, an array even when there is only one; `provider` is the provider name given to `requestLocationUpdates()`.

## See also

- [`locationchange`](location-manager/locationchange-event.md): when it is dispatched
- [`requestLocationUpdates()`](location-manager/requestlocationupdates.md)
- [`ALocation`](a-location.md)
