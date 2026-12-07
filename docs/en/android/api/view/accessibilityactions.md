---
type: reference
native: "android.view.accessibility.AccessibilityNodeInfo#addAction"
---

# `View`: `accessibilityActions` property

The **`accessibilityActions`** property lists the actions the screen reader (TalkBack) offers on this view. Screen reader users can't see the screen, and get things done by swiping and through the screen reader's "Actions" menu: "Delete" and "Archive" on a row of a list, "Expand" on a card, can all go in this list. When the user chooses one in the menu, the [`accessibilityaction`](accessibilityaction-event.md) event is dispatched on the view.

## Value

An array. Each item is one of the two below:

| Form | What it is |
| --- | --- |
| `{ action, label }` | A **standard action**: `action` is one of the names in the table below. `label` is the word the screen reader uses when it reads this action; it can be omitted, in which case it is `null` and the screen reader uses its own wording |
| `{ custom, label }` | A **custom action** of the app's own: `custom` is a name the app makes up, a non-empty string; the screen reader doesn't read it, and the event uses it to tell which action it is. `label` is required: it is the word the screen reader reads in the actions menu |

Names of the standard actions:

| Name | Action |
| --- | --- |
| `'click'` | Tap once |
| `'longClick'` | Long press |
| `'contextClick'` | Open a context menu, the kind a right click opens |
| `'pressAndHold'` | Press and hold |
| `'focus'`, `'clearFocus'` | Take, give up input focus |
| `'select'`, `'clearSelection'` | Select, deselect |
| `'accessibilityFocus'`, `'clearAccessibilityFocus'` | The screen reader's focus moves here, leaves here |
| `'expand'`, `'collapse'` | Expand, collapse |
| `'dismiss'` | Dismiss |
| `'copy'`, `'cut'`, `'paste'` | Copy, cut, paste |
| `'imeEnter'` | Press the action key on the keyboard |
| `'scrollForward'`, `'scrollBackward'` | Scroll forward, backward |
| `'scrollUp'`, `'scrollDown'`, `'scrollLeft'`, `'scrollRight'` | Scroll in one direction |
| `'pageUp'`, `'pageDown'`, `'pageLeft'`, `'pageRight'` | Move one page in one direction |
| `'showOnScreen'` | Scroll to where it can be seen |
| `'showTooltip'`, `'hideTooltip'` | Show, hide the long-press hint |
| `'dragStart'`, `'dragDrop'`, `'dragCancel'` | Start dragging, drop, cancel dragging. Android 12L (API 32) and later only |
| `'showTextSuggestions'` | Show text suggestions. Android 13 and later only |

Actions that take arguments (changing text, selecting a range of text, setting progress, scrolling to a position) aren't in this table.

- Readable: yes. You read back a frozen array, and each item is a frozen object too; a `label` that wasn't written is `null`. Until a new value is written, every read gives the same array.
- Writable: yes. It can be written while the view is free; when the view is put in an activity, it is handed to the system. What is written is a copy: changing the original array afterwards doesn't affect it.
- Default: an empty array.
- Each write replaces the whole list; writing an empty array clears it.
- Actions the view already has by itself (a tappable view has `'click'`) are there even if not written. Writing them in the list only replaces the word the screen reader reads.
- For a standard action in the list that the view doesn't do by itself (such as `'expand'` on an ordinary view), the app listens to [`accessibilityaction`](accessibilityaction-event.md), does it itself, and calls `preventDefault()` to tell the system it has been done.
- In one list, the same standard name, or the same custom name, can appear only once. A standard name and a custom name that are the same don't count as duplicates.
- That written values read back, the event, and [`performAccessibilityAction()`](performaccessibilityaction.md) were verified on a Pixel 6 (Android 17). How the screen reader's actions menu actually lists them, and the words it says, are **not verified on a device**.

### Invalid values

When a standard action name isn't recognized (it is misspelled, or this version of the system doesn't have it), it doesn't throw. The console prints a warning listing all the names available on this version of the system, **the whole write doesn't take effect**, and the value doesn't change:

```
[Nacre] accessibilityActions[0].action has no value "clik"; expected one of: accessibilityFocus / clearAccessibilityFocus / …, ignored
```

The wrong shape throws `TypeError`, and the value doesn't change:

| What was written | Error |
| --- | --- |
| Not an array (`null`, an object) | `accessibilityActions: expected an array of actions, got null` |
| An item that isn't an object | `accessibilityActions[0]: expected an object { action, label } or { custom, label }, got "click"` |
| An item with both `action` and `custom` | `accessibilityActions[0]: give either action or custom, not both` |
| An item with neither | `accessibilityActions[0]: give either action or custom` |
| `custom` is an empty string | `accessibilityActions[0]: custom must not be empty` |
| A custom action without a `label`, or with an empty one | `accessibilityActions[0]: custom action "delete" needs a label` |
| The same name written twice | `accessibilityActions[1]: action "click" is already in the list` |

`label` and `custom` are converted as strings (`String()`): `5` gives `'5'`.

## Examples

```js
const row = new TextView();
row.text = 'Meeting notes for Friday';
row.accessibilityActions = [
  { custom: 'archive', label: 'Archive' },
  { custom: 'delete', label: 'Delete' },
];
row.addEventListener('accessibilityaction', (e) => {
  if (e.custom === 'archive') console.log('Archived');
  if (e.custom === 'delete') console.log('Deleted');
});
console.log(JSON.stringify(row.accessibilityActions));
```

**Effect**: The console prints `[{"custom":"archive","label":"Archive"},{"custom":"delete","label":"Delete"}]`. After it is put in an activity, when the screen reader stops on this row, the user opens the screen reader's actions menu and sees "Archive" and "Delete"; when they choose "Delete", the console prints `Deleted`. How it looks in the screen reader's menu is **not verified on a device**.

```js
const card = new LinearLayout();
card.accessibilityActions = [{ action: 'longClick', label: 'Show menu' }];
```

**Effect**: When the screen reader reads the long-press action, it says "Show menu" instead of "long press". What is said is **not verified on a device**.

## Corresponding Android API

Java's `View` has no method for setting actions: you have to install a `View.AccessibilityDelegate`, call `info.addAction(new AccessibilityAction(id, label))` in `onInitializeAccessibilityNodeInfo()`, and then handle each id in `performAccessibilityAction()`.

| Java | JS |
| --- | --- |
| `AccessibilityAction.ACTION_LONG_CLICK` | `{ action: 'longClick' }` |
| `new AccessibilityAction(AccessibilityNodeInfo.ACTION_LONG_CLICK, "Show menu")` | `{ action: 'longClick', label: 'Show menu' }` |
| `new AccessibilityAction(R.id.delete, "Delete")` | `{ custom: 'delete', label: 'Delete' }` |

In Java a custom action is identified by an integer id, which you register yourself in resources; here it is a name the app makes up, and the runtime issues the id.

## See also

- [`accessibilityaction`](accessibilityaction-event.md): the user performed an action
- [`performAccessibilityAction()`](performaccessibilityaction.md): perform an action from code
- [Make the screen reader read your interface correctly](../../guides/accessibility.md#add-actions-for-the-screen-reader)
