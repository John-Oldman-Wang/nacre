---
type: reference
native: "android.view.View#setClickable"
---

# `View`：`isClickable` 属性

**`isClickable`** 属性表示视图能不能被点。

## 值

布尔值。

- 可读：是。读出来的永远是写进去的值。
- 可写：是。视图自由时也能写。
- 默认值：`false`。[`EditText`](../edit-text.md) 默认是 `true`。
- 视图实际能不能被点，看三样，有一样就能点：
  - 这个属性是 `true`；
  - 视图上有 [`click`](click-event.md) 监听器；
  - 视图是 [`isTextSelectable`](../text-view/istextselectable.md) 为 `true` 的 [`TextView`](../text-view.md)。
- 所以只要听着 `click`，不用写它：写了 `false` 也照样点得到。听着 `click` 时读它，读到的还是写进去的值。
- [`isEnabled`](isenabled.md) 是 `false` 的视图，不管这个属性是什么都点不了。

### 写错时

没有写错的情况：写进去的值按 `Boolean()` 转换。写 `1` 得到 `true`，写 `''`、`null` 得到 `false`，写字符串 `'false'` 得到 `true`。

## 示例

```js
const row = new TextView();
row.text = '设置';
row.addEventListener('click', () => console.log('打开设置'));
console.log(row.isClickable);
```

**效果**：控制台输出 `false`。`row` 放进页面后，点它输出 `打开设置`：听着 `click` 就能点。

## 对应的 Android API

`View.setClickable(boolean)`、`View.isClickable()`，合成了一个可读写的属性。Java 的 `setOnClickListener()` 会顺手把它设成 `true`；这里加 `click` 监听器不改读出来的值，摘掉最后一个监听器之后，能不能点由这个属性决定。

## 参见

- [`isLongClickable`](islongclickable.md)
- [`click` 事件](click-event.md)
- [`isEnabled`](isenabled.md)
