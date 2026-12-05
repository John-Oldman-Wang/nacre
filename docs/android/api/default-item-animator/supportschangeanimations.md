---
type: reference
native: "androidx.recyclerview.widget.SimpleItemAnimator#setSupportsChangeAnimations"
---

# `DefaultItemAnimator`：`supportsChangeAnimations` 属性

**`supportsChangeAnimations`** 属性表示一项的 id 没变、`viewType` 变了时，要不要让旧格子和新格子交叉淡入淡出。

## 值

布尔值。

- 可读：是。
- 可写：是。随时能写，读回的是写进去的值。写入时按真假值转换。
- 默认值：`true`。
- `true`：旧格子淡出、新格子淡入，同时进行，用 [`changeDuration`](changeduration.md) 的时长。
- `false`：旧格子直接消失，新格子按「新加的项」的动画淡入，用 [`addDuration`](addduration.md) 的时长。
- 只管 `viewType` 变了的项。[`rebindItems()`](../recycler-view/rebinditems.md) 在原来的格子上重新填，不管这个属性是什么都不播放动画。
- 用着它的列表在页面上时，改了马上生效。

在 Pixel 6（Android 17）上，四个时长都放慢到默认的 5 倍：开着时交叉淡入淡出用了一秒多；关掉以后旧格子直接消失，新格子约 0.4 秒淡入。

### 写错时

不报错。任何值都按真假值转换。

## 示例

```js
const list = new RecyclerView();
list.items = [{ id: 'a', viewType: 'collapsed' }];
const animator = list.itemAnimator;
if (animator !== null) animator.supportsChangeAnimations = false;
list.items = [{ id: 'a', viewType: 'expanded' }];
```

**效果**：放进页面后，`a` 从 `collapsed` 那种格子换成 `expanded` 那种格子时，旧格子直接消失，新格子淡入。

## 对应的 Android API

`SimpleItemAnimator.setSupportsChangeAnimations(boolean)` 和 `getSupportsChangeAnimations()`。`DefaultItemAnimator` 是 `SimpleItemAnimator` 的子类。

## 参见

- [`changeDuration`](changeduration.md)：交叉淡入淡出用多久
- [`items`](../recycler-view/items.md)：`viewType` 变了的项怎么更新
