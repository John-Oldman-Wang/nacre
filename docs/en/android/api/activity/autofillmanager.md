---
type: reference
native: "android.content.Context#getSystemService"
---

# `Activity`: `autofillManager` property

The **`autofillManager`** read-only property is this activity's [`AutofillManager`](../autofill-manager.md): read whether autofill is on, tell the system that a fill was completed or abandoned, and ask the autofill service for suggestions.

## Value

An [`AutofillManager`](../autofill-manager.md).

- Readable: yes. For the same activity every read gives the same object.
- Writable: no. Assigning to it throws `TypeError`.
- There is one per activity; different activities have different objects. The system's autofill works per activity, and there is none on `application`.
- After the activity is destroyed it still reads the same object. Its [`isEnabled`](../autofill-manager/isenabled.md), [`hasEnabledAutofillServices`](../autofill-manager/hasenabledautofillservices.md), and [`isAutofillSupported`](../autofill-manager/isautofillsupported.md) read the values at the moment of destruction; [`commit()`](../autofill-manager/commit.md), [`cancel()`](../autofill-manager/cancel.md), and [`requestAutofill()`](../autofill-manager/requestautofill.md) throw `InvalidStateError`.

## Examples

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const manager = activity.autofillManager;
  console.log(manager === activity.autofillManager, manager instanceof AutofillManager);
});
```

**Result**: The console prints `true true`.

## Corresponding Android API

`Context.getSystemService(AutofillManager.class)`, called on the activity in Java; here it hangs directly off the activity.

## See also

- [`AutofillManager`](../autofill-manager.md)
- [`autofillHints`](../view/autofillhints.md): tell the service what each text field holds
