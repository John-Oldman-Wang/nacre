---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#onChildDraw"
---

# `RecyclerView`: `itemswipemove` event

The **`itemswipemove`** event is dispatched each frame the item being swiped moves, carrying how far the row is from its original position this frame.

## Syntax

```
list.addEventListener('itemswipemove', (event) => { })
```

## Event object

[`RecyclerViewItemOffsetEvent`](../recycler-view-item-offset-event.md), which carries these read-only fields besides `type` and `target`:

**[`dx`](../recycler-view-item-offset-event/dx.md), [`dy`](../recycler-view-item-offset-event/dy.md)**

How far the row is horizontally and vertically from its original position this frame, in [dp](../units.md). When swiping left, `dx` is negative.

**[`isActive`](../recycler-view-item-offset-event/isactive.md)**

`true` while the finger is still down, and `false` after it lets go.

**[`view`](../recycler-view-item-event/view.md), [`id`](../recycler-view-item-event/id.md)**

The row being swiped and the id of that item.

- It can be canceled: `cancelable` is `true`. If the listener calls `preventDefault()`, the system doesn't translate the row this frame.

## When it is dispatched

- Once per frame after [`itemswipestart`](itemswipestart-event.md): while the finger is swiping, and during the animation of the row springing back or sliding out after letting go. It isn't dispatched after [`itemdismiss`](itemdismiss-event.md).
- It is dispatched immediately: the system waits for the listener to finish before drawing this frame. Do only light work in the listener.
- When not canceled, the system translates the whole row by `dx`, and reading the row's [`translationX`](../view/translationx.md) gives the on-screen value. After the swipe finishes, the translation is reset to `0`.
- When canceled, the row doesn't move (`translationX` stays `0`), but the swipe goes on as usual: if it is swiped out far enough, `itemdismiss` is still dispatched and the item is still removed. So you can leave the row still and move only one layer inside it, revealing what is underneath.

Tried with a finger on a Pixel 6 (Android 17): the row was made of two layers, `preventDefault()` was called in `itemswipemove`, and only the top layer was moved by `dx`; the red background of the bottom layer was revealed as the swipe went on.

## Examples

```js
/** @type {WeakMap<View, View>} */
const fronts = new WeakMap();
const list = new RecyclerView();
list.swipeDirections = ['left'];

list.addEventListener('createview', (e) => {
  const cell = new FrameLayout();
  cell.layout = { width: 'matchParent', height: 64 };
  cell.background = new ColorDrawable('#e53935');
  const front = new TextView();
  front.layout = { width: 'matchParent', height: 'matchParent' };
  front.background = new ColorDrawable('#ffffff');
  cell.addView(front);
  fronts.set(cell, front);
  e.view = cell;
});
list.addEventListener('itemswipemove', (e) => {
  const front = e.view === null ? undefined : fronts.get(e.view);
  if (front === undefined) return;
  e.preventDefault();
  front.translationX = e.dx;
});
```

**Effect**: After the list is put in an activity, swiping an item to the left makes the white top layer follow the finger to the left, revealing the red base on the right; if it is swiped out far enough, the item is removed.

## Corresponding Android API

`ItemTouchHelper.Callback.onChildDraw(Canvas, RecyclerView, ViewHolder, float dX, float dY, int actionState, boolean isCurrentlyActive)`, the calls where `actionState` is `ACTION_STATE_SWIPE`. `dX` and `dY` are pixels; here they are dp. In Java you override `onChildDraw()` and draw the background on the `Canvas`; in JS you use two layers of views, and after calling `preventDefault()` you move the top layer yourself.

## See also

- [`itemdismiss`](itemdismiss-event.md): it was swiped away
- [Drag to reorder and swipe to dismiss](../../guides/list-drag-and-swipe.md#reveal-a-color-underneath-while-swiping)
