---
type: reference
native: "androidx.recyclerview.widget.DefaultItemAnimator#DefaultItemAnimator()"
---

# `DefaultItemAnimator()` 构造函数

**`DefaultItemAnimator()`** 构造函数创建一个 [`DefaultItemAnimator`](../default-item-animator.md)：列表里的项增删、挪动时播放的动画。

## 语法

```
new DefaultItemAnimator()
```

### 参数

无。多传的参数被忽略。

### 返回值

一个新的 `DefaultItemAnimator`。时长都是默认值：`addDuration` 和 `removeDuration` 是 120 毫秒，`moveDuration` 和 `changeDuration` 是 250 毫秒；`supportsChangeAnimations` 是 `true`。

### 异常

无。

## 说明

每个列表一开始就有一个自己的 `DefaultItemAnimator`，只是改时长的话，直接改 `list.itemAnimator` 读到的那个，不用新建。要几个列表用同一组时长，新建一个，写进每个列表的 [`itemAnimator`](../recycler-view/itemanimator.md)。

## 示例

```js
const animator = new DefaultItemAnimator();
console.log(animator.addDuration, animator.removeDuration, animator.moveDuration, animator.changeDuration);
```

**结果**：控制台输出 `120 120 250 250`。

## 对应的 Android API

`new DefaultItemAnimator()`。

## 参见

- [`itemAnimator`](../recycler-view/itemanimator.md)：把动画交给列表
