---
type: reference
---

# `BiometricHelpEvent`

**`BiometricHelpEvent`** represents a hint the system gives while the authentication dialog is showing and the sensor reads: what happened, and what the system wants to say to the user.

The [`authenticationhelp`](biometric-prompt/authenticationhelp-event.md) event of [`BiometricPrompt`](biometric-prompt.md) is this class.

**Inheritance**: [`Event`](event.md) → `BiometricHelpEvent`

## Constructor

[`BiometricHelpEvent()`](biometric-help-event/constructor.md)

Creates a `BiometricHelpEvent`; `helpCode` must be given. The runtime creates one itself when it fires `authenticationhelp`; app code can use it to build an event object and fire it with [`dispatchEvent()`](event-target/dispatchevent.md) to try out a listener.

## Instance properties

Also inherits the properties of [`Event`](event.md); the most commonly used are `type` and `target`. The properties below are read-only; assigning to them throws `TypeError`.

| Property | Description |
| --- | --- |
| [`helpCode`](biometric-help-event/helpcode.md) <small>read-only</small> | What happened, for example only part of the finger touched |
| [`helpString`](biometric-help-event/helpstring.md) <small>read-only</small> | A line the system gives the user, in the phone's language |

These properties live on the prototype, not on the event object itself: `Object.keys(event)` and `{ ...event }` don't include them, so read them one by one. See [Events with fields](event.md#events-with-fields).

## Events that use this class

| Object | Events |
| --- | --- |
| [`BiometricPrompt`](biometric-prompt.md) | [`authenticationhelp`](biometric-prompt/authenticationhelp-event.md) |

It can't be canceled.

## Examples

```js
const prompt = new BiometricPrompt({ title: 'Unlock', negativeButtonText: 'Cancel' });
prompt.addEventListener('authenticationhelp', (e) => {
  console.log(e instanceof BiometricHelpEvent, e.helpCode, e.helpString);
});
prompt.dispatchEvent(new BiometricHelpEvent('authenticationhelp', { helpCode: 'acquiredTooFast', helpString: 'Finger moved too fast' }));
```

**Result**: The console prints `true acquiredTooFast Finger moved too fast`. An event you dispatch yourself runs the listeners on the spot and shows no dialog.

## Corresponding Android API

There is no corresponding Java class. `helpCode` and `helpString` come from the two parameters of `BiometricPrompt.AuthenticationCallback.onAuthenticationHelp(int helpCode, CharSequence helpString)`.

## See also

- [`authenticationhelp`](biometric-prompt/authenticationhelp-event.md): when it is dispatched
- [`BiometricPrompt`](biometric-prompt.md)
