---
type: reference
native: "androidx.recyclerview.widget.ItemTouchHelper.Callback#isLongPressDragEnabled"
---

# `RecyclerView`：`isLongPressDragEnabled` 属性

**`isLongPressDragEnabled`** 属性表示长按一项是否就开始拖它。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`true`。
- `true`：[`dragDirections`](dragdirections.md) 不是空数组时，长按一项（这一种在 [`dragViewTypes`](dragviewtypes.md) 里）就开始拖。
- `false`：长按不开始拖。只有在拖把手的 `touchstart` 里调 [`startDrag()`](startdrag.md) 才开始。格子里既要能长按做别的事、又要能拖动排序时，用这种写法。

### 写错时

不报错。值按 JS 的真假值转换：`0` 得到 `false`。

## 示例

```js
const list = new RecyclerView();
list.dragDirections = ['up', 'down'];
list.isLongPressDragEnabled = false;
list.addEventListener('createview', (e) => {
  const row = new LinearLayout();
  row.orientation = 'horizontal';
  row.layout = { width: 'matchParent', height: 56 };
  const handle = new TextView();
  handle.text = '≡';
  handle.layout = { width: 48, height: 'matchParent' };
  handle.addEventListener('touchstart', () => list.startDrag(row));
  row.addView(handle);
  e.view = row;
});
```

**效果**：放进页面后，长按一项不再开始拖；手指按在左边的 `≡` 上一动，这一项就跟着拖起来。

## 对应的 Android API

`ItemTouchHelper.Callback.isLongPressDragEnabled()`。Java 要继承 `Callback` 覆写它，JS 里是列表上的一个状态。

## 参见

- [`startDrag()`](startdrag.md)：从拖把手开始拖
- [拖动排序和滑动删除](../../guides/list-drag-and-swipe.md#用拖把手拖)
