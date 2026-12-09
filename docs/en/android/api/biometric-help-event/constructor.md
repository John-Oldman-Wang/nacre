---
type: reference
---

# `BiometricHelpEvent()` constructor

The **`BiometricHelpEvent()`** constructor creates a [`BiometricHelpEvent`](../biometric-help-event.md).

## Syntax

```
new BiometricHelpEvent(type, { helpCode })
new BiometricHelpEvent(type, { helpCode, helpString, cancelable })
```

### Parameters

**`type`**

The event name, converted to a string with `String()`. The runtime fires `'authenticationhelp'`.

**`options.helpCode`**

Required; corresponds to [`helpCode`](helpcode.md). Converted to a string with `String()`, and must be one of these names: `'acquiredGood'`, `'acquiredPartial'`, `'acquiredInsufficient'`, `'acquiredImagerDirty'`, `'acquiredTooSlow'`, `'acquiredTooFast'`, `'acquiredVendor'`. For what each name means, see [`helpCode`](helpcode.md).

**`options.helpString`**

Optional; corresponds to [`helpString`](helpstring.md). Converted to a string with `String()`; `null` becomes the empty string. Defaults to `''`.

**`options.cancelable`**

Optional, a boolean converted by truthiness. Defaults to `false`.

Members whose value is `undefined` count as not given.

### Return value

The new `BiometricHelpEvent`.

### Exceptions

**`TypeError`**

- The event name is missing: `Failed to construct 'BiometricHelpEvent': 1 argument required, but only 0 present.`
- No options, or `helpCode` not given: `Failed to construct 'BiometricHelpEvent': init.helpCode is required`
- `helpCode` is not one of those names: `BiometricHelpEvent: init.helpCode has no value "wet"; expected one of: acquiredGood / acquiredPartial / acquiredInsufficient / acquiredImagerDirty / acquiredTooSlow / acquiredTooFast / acquiredVendor`
- Called as a function, without `new`.

## Examples

```js
const event = new BiometricHelpEvent('authenticationhelp', { helpCode: 'acquiredImagerDirty', helpString: 'Clean the sensor' });
console.log(event.helpCode, event.helpString, event.cancelable);
const bare = new BiometricHelpEvent('authenticationhelp', { helpCode: 'acquiredPartial' });
console.log(JSON.stringify(bare.helpString));
```

**Result**: The console prints `acquiredImagerDirty Clean the sensor false`, then `""`.

```js
try {
  new BiometricHelpEvent('authenticationhelp', /** @type {any} */ ({ helpString: 'Slow down' }));
} catch (err) {
  console.log(err instanceof TypeError);
}
```

**Result**: The console prints `true`: `helpCode` wasn't given.

## Corresponding Android API

There is no corresponding Java API. When the system calls `BiometricPrompt.AuthenticationCallback.onAuthenticationHelp()`, the runtime puts its two parameters into the event object.

## See also

- [`BiometricHelpEvent`](../biometric-help-event.md)
- [`authenticationhelp`](../biometric-prompt/authenticationhelp-event.md)
- [`dispatchEvent()`](../event-target/dispatchevent.md): fire an event you created yourself
