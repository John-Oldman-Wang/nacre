---
type: reference
native: "androidx.recyclerview.widget.StaggeredGridLayoutManager#StaggeredGridLayoutManager(int, int)"
---

# `StaggeredGridLayoutManager()` 构造函数

**`StaggeredGridLayoutManager()`** 构造函数创建一个 [`StaggeredGridLayoutManager`](../staggered-grid-layout-manager.md)：把列表的项排成瀑布流的排列方式。

## 语法

```
new StaggeredGridLayoutManager({ spanCount })
new StaggeredGridLayoutManager({ spanCount, orientation, reverseLayout, gapStrategy, fullSpanViewTypes })
```

### 参数

**`options.spanCount`**

必填。分几列（横着排时分几行），1 或更大的整数，值按 `Number()` 转换，小数向零取整。见 [`spanCount`](spancount.md)。

**`options.orientation`**

可选。`'vertical'` 或 `'horizontal'`，默认 `'vertical'`。见 [`orientation`](orientation.md)。

**`options.reverseLayout`**

可选。布尔值，按真假值转换，默认 `false`。见 [`reverseLayout`](reverselayout.md)。

**`options.gapStrategy`**

可选。`'none'` 或 `'moveItemsBetweenSpans'`，默认 `'moveItemsBetweenSpans'`。见 [`gapStrategy`](gapstrategy.md)。

**`options.fullSpanViewTypes`**

可选。横跨所有列的项的 `viewType`：一个数组或别的能迭代的对象，每个元素按 `String()` 转成字符串。默认 `[]`。见 [`fullSpanViewTypes`](fullspanviewtypes.md)。

值是 `undefined` 的成员等于没给。

### 返回值

一个新的 `StaggeredGridLayoutManager`，还没有被任何列表用着，四个页面值都是 `null`。

### 异常

依次查 `spanCount`、`fullSpanViewTypes`、`orientation`、`gapStrategy`。

**`TypeError`**

- options 不是对象，比如传了 `2`：`StaggeredGridLayoutManager: the options are not an object`。
- 没给 `spanCount`，包括没传 options、options 是 `null`：`StaggeredGridLayoutManager: spanCount is required`。
- `spanCount` 不是有限的数：`StaggeredGridLayoutManager: spanCount: expected a finite number, got "x"`。
- `fullSpanViewTypes` 不是能迭代的对象：`StaggeredGridLayoutManager: fullSpanViewTypes: expected an array, got "header"`。
- `orientation` 写错：`StaggeredGridLayoutManager: orientation has no value "diagonal"; expected one of: horizontal / vertical`。
- `gapStrategy` 写错：`StaggeredGridLayoutManager: gapStrategy has no value "bad"; expected one of: none / moveItemsBetweenSpans`。

**`RangeError`**

`spanCount` 取整之后小于 1：`StaggeredGridLayoutManager: spanCount: expected an integer not less than 1, got 0`。

## 示例

```js
const lm = new StaggeredGridLayoutManager({ spanCount: 2, fullSpanViewTypes: ['header'] });
console.log(lm.spanCount, lm.gapStrategy, lm.fullSpanViewTypes.join(','));
```

**结果**：控制台输出 `2 moveItemsBetweenSpans header`。

```js
try {
  // @ts-expect-error gapStrategy 只收 'none' 和 'moveItemsBetweenSpans'
  new StaggeredGridLayoutManager({ spanCount: 2, gapStrategy: 'bad' });
} catch (err) {
  console.log(String(err));
}
```

**结果**：控制台输出 `TypeError: StaggeredGridLayoutManager: gapStrategy has no value "bad"; expected one of: none / moveItemsBetweenSpans`。

## 对应的 Android API

`new StaggeredGridLayoutManager(int spanCount, int orientation)`。参数写进 options 对象；`StaggeredGridLayoutManager.VERTICAL`、`HORIZONTAL` 写成 `'vertical'`、`'horizontal'`。`reverseLayout`、`gapStrategy` 对应构造之后再调的 setter，`fullSpanViewTypes` 对应格子 `LayoutParams` 上的 `setFullSpan()`。

## 参见

- [`StaggeredGridLayoutManager`](../staggered-grid-layout-manager.md)
