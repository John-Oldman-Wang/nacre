---
type: reference
native: "android.view.View#setLongClickable"
---

# `View`：`isLongClickable` 属性

**`isLongClickable`** 属性表示视图能不能被长按。

## 值

布尔值。

- 可读：是。读出来的永远是写进去的值。
- 可写：是。视图自由时也能写。
- 默认值：`false`。[`EditText`](../edit-text.md) 默认是 `true`。
- 视图实际能不能被长按，看三样，有一样就能长按：
  - 这个属性是 `true`；
  - 视图上有 [`longclick`](longclick-event.md) 监听器；
  - 视图是 [`isTextSelectable`](../text-view/istextselectable.md) 为 `true` 的 [`TextView`](../text-view.md)。
- 所以只要听着 `longclick`，不用写它：写了 `false` 也照样能长按。听着 `longclick` 时读它，读到的还是写进去的值。

### 写错时

没有写错的情况：写进去的值按 `Boolean()` 转换。写 `1` 得到 `true`，写 `''`、`null` 得到 `false`，写字符串 `'false'` 得到 `true`。

## 示例

```js
const item = new TextView();
item.text = '照片';
item.addEventListener('longclick', () => console.log('显示菜单'));
console.log(item.isLongClickable);
```

**效果**：控制台输出 `false`。`item` 放进页面后，按住它输出 `显示菜单`：听着 `longclick` 就能长按。

## 对应的 Android API

`View.setLongClickable(boolean)`、`View.isLongClickable()`，合成了一个可读写的属性。Java 的 `setOnLongClickListener()` 会顺手把它设成 `true`；这里加 `longclick` 监听器不改读出来的值。

## 参见

- [`isClickable`](isclickable.md)
- [`longclick` 事件](longclick-event.md)
