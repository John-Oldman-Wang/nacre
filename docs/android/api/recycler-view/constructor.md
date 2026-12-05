---
type: reference
native: "androidx.recyclerview.widget.RecyclerView#RecyclerView(Context)"
---

# `RecyclerView()` 构造函数

**`RecyclerView()`** 构造函数创建一个自由的 [`RecyclerView`](../recycler-view.md)：没有项，没有排列方式，还不属于任何页面。

## 语法

```
new RecyclerView()
```

### 参数

无。多传的参数被忽略。

### 返回值

一个新的 `RecyclerView`。它的每个属性都是默认值：`items` 是 `[]`，`layoutManager` 是 `null`，`activity` 和 `parent` 是 `null`。

### 异常

无。

## 说明

建出来的列表是[自由](../native-classes.md#视图建出来是自由的)的：可以写 `items`、`layoutManager`，加 `createview`、`bindview` 的监听器；放进页面之后才在屏幕上显示，系统这时才开始派发 `createview` 和 `bindview`。

`layoutManager` 是 `null` 时列表什么都不排。至少要给它一个排列方式，项才会显示出来。

## 示例

```js
const list = new RecyclerView();
console.log(list.activity, list.items.length, list.layoutManager);
list.layoutManager = new LinearLayoutManager();
list.items = ['a', 'b'];
```

**结果**：控制台输出 `null 0 null`。之后给了排列方式和两项，放进页面后显示两项。

## 对应的 Android API

`new RecyclerView(context)`。JS 里不传 `Context`：列表放进哪个页面，就在哪个页面上建出原生的列表。不用设 Adapter：内容写在 [`items`](items.md) 上，格子在 [`createview`](createview-event.md) 里建。

## 参见

- [`items`](items.md)：列表的内容
- [`layoutManager`](layoutmanager.md)：项怎么排
- [原生类](../native-classes.md#视图建出来是自由的)：自由和挂上
