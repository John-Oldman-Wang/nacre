---
type: reference
native: "androidx.recyclerview.widget.LinearLayoutManager#LinearLayoutManager(Context, int, boolean)"
---

# `LinearLayoutManager()` 构造函数

**`LinearLayoutManager()`** 构造函数创建一个 [`LinearLayoutManager`](../linear-layout-manager.md)：把列表的项排成一列或一行的排列方式。

## 语法

```
new LinearLayoutManager()
new LinearLayoutManager({ orientation, reverseLayout, stackFromEnd, initialPrefetchItemCount, recycleChildrenOnDetach, smoothScrollbarEnabled })
```

### 参数

options 的每一项都可以不给，不给时取默认值。每一项对应同名的属性，含义见属性的页面。

**`options.orientation`**

`'vertical'`（排成一列）或 `'horizontal'`（排成一行）。默认 `'vertical'`。见 [`orientation`](orientation.md)。

**`options.reverseLayout`**

布尔值，按真假值转换。默认 `false`。见 [`reverseLayout`](reverselayout.md)。

**`options.stackFromEnd`**

布尔值，按真假值转换。默认 `false`。见 [`stackFromEnd`](stackfromend.md)。

**`options.initialPrefetchItemCount`**

0 或更大的整数，小数向零取整。默认 `2`。见 [`initialPrefetchItemCount`](initialprefetchitemcount.md)。

**`options.recycleChildrenOnDetach`**

布尔值，按真假值转换。默认 `false`。见 [`recycleChildrenOnDetach`](recyclechildrenondetach.md)。

**`options.smoothScrollbarEnabled`**

布尔值，按真假值转换。默认 `true`。见 [`smoothScrollbarEnabled`](smoothscrollbarenabled.md)。

值是 `undefined` 的成员等于没给。整个 options 是 `null` 或 `undefined` 时等于空对象。

### 返回值

一个新的 `LinearLayoutManager`，还没有被任何列表用着，四个页面值都是 `null`。

### 异常

**`TypeError`**

- options 不是对象，比如传了 `5`：`LinearLayoutManager: the options are not an object`。
- `orientation` 不是 `'vertical'` 或 `'horizontal'`：`LinearLayoutManager: orientation has no value "diagonal"; expected one of: horizontal / vertical`。
- `initialPrefetchItemCount` 不是有限的数：`LinearLayoutManager: initialPrefetchItemCount: expected a finite number, got "x"`。

**`RangeError`**

`initialPrefetchItemCount` 取整之后是负数：`LinearLayoutManager: initialPrefetchItemCount: expected an integer not less than 0, got -1`。

## 示例

```js
const column = new LinearLayoutManager();
const row = new LinearLayoutManager({ orientation: 'horizontal', reverseLayout: true });
console.log(column.orientation, row.orientation, row.reverseLayout);
```

**结果**：控制台输出 `vertical horizontal true`。

```js
try {
  // @ts-expect-error orientation 只收 'horizontal' 和 'vertical'
  new LinearLayoutManager({ orientation: 'diagonal' });
} catch (err) {
  console.log(String(err));
}
```

**结果**：控制台输出 `TypeError: LinearLayoutManager: orientation has no value "diagonal"; expected one of: horizontal / vertical`。

## 对应的 Android API

`new LinearLayoutManager(Context context, int orientation, boolean reverseLayout)` 和 `new LinearLayoutManager(Context context)`。不传 `Context`。参数和之后要调的 setter 都写进一个 options 对象；`RecyclerView.VERTICAL`、`HORIZONTAL` 写成 `'vertical'`、`'horizontal'`。

## 参见

- [`LinearLayoutManager`](../linear-layout-manager.md)
- [`layoutManager`](../recycler-view/layoutmanager.md)：把它交给列表
