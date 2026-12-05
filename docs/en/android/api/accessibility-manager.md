---
type: reference
native: android.view.accessibility.AccessibilityManager
status: partial
---

# `AccessibilityManager`

**`AccessibilityManager`** represents the state of the accessibility services on the phone: whether the screen reader (TalkBack) is on, whether any other accessibility service is on, and how long the interface should stay up when the user has asked for more time in the accessibility settings. There is one for the whole app, available from [`application.accessibilityManager`](application/accessibilitymanager.md).

An accessibility service is a program in the system that helps the user operate the phone. The screen reader is the most common one: it reads out what is on the screen, for users who can't see the screen well.

**Inheritance**: `EventTarget` → `AccessibilityManager`

For how to give views the names and states the screen reader reads out, see the guide [Make the screen reader read your interface correctly](../guides/accessibility.md).

## Constructor

It can't be created with `new`. `new AccessibilityManager()` throws `TypeError`. Use [`application.accessibilityManager`](application/accessibilitymanager.md); every read returns the same object.

## Instance properties

| Property | Description |
| --- | --- |
| [`isEnabled`](accessibility-manager/isenabled.md) <small>read-only</small> | Whether any accessibility service is on |
| [`isTouchExplorationEnabled`](accessibility-manager/istouchexplorationenabled.md) <small>read-only</small> | Whether "touch exploration" is on: `true` while the screen reader is on |

## Instance methods

| Method | Description |
| --- | --- |
| [`getRecommendedTimeoutMillis()`](accessibility-manager/getrecommendedtimeoutmillis.md) | How long a piece of interface that disappears by itself should stay |
| [`interrupt()`](accessibility-manager/interrupt.md) | Interrupts what the screen reader is reading |

## Events

| Event | Dispatched when |
| --- | --- |
| [`enabledchange`](accessibility-manager/enabledchange-event.md) | `isEnabled` changed |
| [`touchexplorationenabledchange`](accessibility-manager/touchexplorationenabledchange-event.md) | `isTouchExplorationEnabled` changed |

## Telling whether the screen reader is on

To tell whether the screen reader is on, look at `isTouchExplorationEnabled`, not `isEnabled`. `isEnabled` is also `true` while another accessibility service such as a password manager is on, and the user is not necessarily using a screen reader.

## Examples

### Stop the auto-advancing carousel while the screen reader is on

Starting from a blank app, stop a carousel that advances every 3 seconds while the screen reader is on, and resume it after the screen reader is turned off.

```js
const manager = application.accessibilityManager;
let timer = 0;

function startCarousel() {
  if (timer !== 0) return;
  timer = setInterval(() => {
    console.log('Next slide');
  }, 3000);
}

function stopCarousel() {
  clearInterval(timer);
  timer = 0;
}

function update() {
  if (manager.isTouchExplorationEnabled) stopCarousel();
  else startCarousel();
}

update();
manager.addEventListener('touchexplorationenabledchange', update);
```

**Effect**

- While the screen reader is off, the console prints `Next slide` every 3 seconds.
- After the screen reader is turned on, it stops printing; after the screen reader is turned off, it starts printing again.

When the screen reader is switched on and off, `isTouchExplorationEnabled` changes and the event arrives. This was verified by actually switching TalkBack on and off in an acceptance case.

## Corresponding Android API

| Java | JS |
| --- | --- |
| `context.getSystemService(AccessibilityManager.class)` | `application.accessibilityManager` |
| `am.isEnabled()` | `am.isEnabled` |
| `am.isTouchExplorationEnabled()` | `am.isTouchExplorationEnabled` |
| `am.addAccessibilityStateChangeListener(l)` | `am.addEventListener('enabledchange', …)` |
| `am.addTouchExplorationStateChangeListener(l)` | `am.addEventListener('touchexplorationenabledchange', …)` |
| `am.getRecommendedTimeoutMillis(3000, FLAG_CONTENT_TEXT \| FLAG_CONTENT_CONTROLS)` | `am.getRecommendedTimeoutMillis(3000, ['text', 'controls'])` |
| `am.interrupt()` | `am.interrupt()` |

## See also

- [Make the screen reader read your interface correctly](../guides/accessibility.md)
- [`Application`](application.md): `accessibilityManager` is attached to it
