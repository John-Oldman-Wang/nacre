---
type: reference
native: EventTarget.removeEventListener
---

# `EventTarget`: `removeEventListener()` method

The **`removeEventListener()`** method removes a listener registered with [`addEventListener()`](addeventlistener.md).

## Syntax

```
removeEventListener(type, callback)
```

### Parameters

**`type`**

The event name; must match the one used when registering.

**`callback`**

Must be the same function used when registering.

### Return value

None (`undefined`).

### Exceptions

None. A function that was never registered doesn't throw; nothing happens.

## Examples

```js
const onTrimMemory = () => {
  console.log('The system asks the app to free memory');
};
application.addEventListener('trimmemory', onTrimMemory);
application.removeEventListener('trimmemory', onTrimMemory);
```

**Effect**: nothing is printed when the system asks the app to free memory afterwards.

## Corresponding Android API

Corresponds to setting a listener back to `null` in Java (for example `setOnClickListener(null)`) and unregistering callbacks (`unregisterActivityLifecycleCallbacks()`).

## See also

- [`addEventListener()`](addeventlistener.md)
