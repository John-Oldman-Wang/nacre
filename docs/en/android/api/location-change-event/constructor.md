---
type: reference
---

# `LocationChangeEvent()` constructor

The **`LocationChangeEvent()`** constructor creates a [`LocationChangeEvent`](../location-change-event.md).

## Syntax

```
new LocationChangeEvent(type, { provider })
new LocationChangeEvent(type, { provider, locations, cancelable })
```

### Parameters

**`type`**

The event name, converted to a string with `String()`. The runtime dispatches `'locationchange'`.

**`options.provider`**

Required; corresponds to [`provider`](provider.md). Converted to a string with `String()`; `null` gives the empty string.

**`options.locations`**

Optional; corresponds to [`locations`](locations.md). An array or another iterable whose items must all be [`ALocation`](../a-location.md)s. Defaults to an empty array.

**`options.cancelable`**

Optional, a boolean, converted by truthiness. Defaults to `false`.

A member whose value is `undefined` counts as not given.

### Return value

The new `LocationChangeEvent`. `locations` is a new frozen array, in the order given.

### Exceptions

**`TypeError`**

- No event name: `Failed to construct 'LocationChangeEvent': 1 argument required, but only 0 present.`
- No options, or `provider` not given: `Failed to construct 'LocationChangeEvent': init.provider is required`
- `locations` is not an array or iterable, or one of its items is not an `ALocation`: for example `LocationChangeEvent: init.locations must be an array of ALocation, got Object`
- Called as a function, without `new`.

## Examples

### Trying a listener without positioning

```js
const manager = application.locationManager;
manager.addEventListener('locationchange', (e) => {
  console.log('Received', e.provider, e.locations[0].latitude, e.locations[0].longitude);
});
const fake = new ALocation({ provider: 'gps', latitude: 31.2304, longitude: 121.4737 });
manager.dispatchEvent(new LocationChangeEvent('locationchange', { provider: 'gps', locations: [fake] }));
```

**Result**: The console prints `Received gps 31.2304 121.4737`. An event you dispatch yourself runs the listeners on the spot; it needs no location permission, and the system's positioning is not affected.

### Invalid values

```js
try {
  new LocationChangeEvent('locationchange', /** @type {any} */ ({ locations: [] }));
} catch (err) {
  console.log(err instanceof TypeError);
}
```

**Result**: The console prints `true`: `provider` wasn't given.

## Corresponding Android API

There is no corresponding system API. The runtime creates this event object in `LocationListener.onLocationChanged()`.

## See also

- [`LocationChangeEvent`](../location-change-event.md)
- [`locationchange`](../location-manager/locationchange-event.md)
- [`dispatchEvent()`](../event-target/dispatchevent.md): dispatching an event you created
