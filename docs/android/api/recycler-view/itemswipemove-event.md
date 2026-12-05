---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#onChildDraw"
---

# `RecyclerView`：`itemswipemove` 事件

**`itemswipemove`** 事件在被划的那一项每动一帧时派发，带着格子这一帧离原位多远。

## 语法

```
list.addEventListener('itemswipemove', (event) => { })
```

## 事件对象

[`RecyclerViewItemOffsetEvent`](../recycler-view-item-offset-event.md)，除 `type`、`target` 外带这些只读字段：

**[`dx`](../recycler-view-item-offset-event/dx.md)、[`dy`](../recycler-view-item-offset-event/dy.md)**

格子这一帧横着、竖着离原位多远，[dp](../units.md)。往左划 `dx` 是负的。

**[`isActive`](../recycler-view-item-offset-event/isactive.md)**

手指还按着时是 `true`，松手后是 `false`。

**[`view`](../recycler-view-item-event/view.md)、[`id`](../recycler-view-item-event/id.md)**

被划的格子和那一项的 id。

- 可以取消：`cancelable` 是 `true`。监听器调了 `preventDefault()`，系统这一帧不平移格子。

## 什么时候派发

- 在 [`itemswipestart`](itemswipestart-event.md) 之后每一帧一次：手指划着的时候，和松手后格子弹回来、或者滑出去的动画里。[`itemdismiss`](itemdismiss-event.md) 之后不再派发。
- 当场派发：系统画这一帧之前等监听器执行完。监听器里只做轻的事。
- 不取消时，系统按 `dx` 平移整个格子，读格子的 [`translationX`](../view/translationx.md) 读到的是屏幕上的值。划完之后平移还原成 `0`。
- 取消时，格子不动（`translationX` 一直是 `0`），但划动照样进行：划出去够远，照样派发 `itemdismiss`、照样删掉。所以可以让格子不动，只挪格子里的某一层，露出底下的东西。

在 Pixel 6（Android 17）上用手指试过：格子做成两层，在 `itemswipemove` 里调 `preventDefault()`、只按 `dx` 挪上面一层，底下一层的红色背景随着划动露出来。

## 示例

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

**效果**：列表放进页面后，往左划一项，白色的上层跟着手指往左走，右边露出红色的底；划出去够远，这一项被删掉。

## 对应的 Android API

`ItemTouchHelper.Callback.onChildDraw(Canvas, RecyclerView, ViewHolder, float dX, float dY, int actionState, boolean isCurrentlyActive)`，`actionState` 是 `ACTION_STATE_SWIPE` 的那几次。`dX`、`dY` 是像素，这里是 dp。Java 覆写 `onChildDraw()`、在 `Canvas` 上画背景；JS 里用两层视图，调 `preventDefault()` 后自己挪上面一层。

## 参见

- [`itemdismiss`](itemdismiss-event.md)：划走了
- [拖动排序和滑动删除](../../guides/list-drag-and-swipe.md#划的时候露出底下的颜色)
