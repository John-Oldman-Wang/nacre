---
type: reference
native: CGVector.dx
---

# `CGVector`：`dx` 属性

**`dx`** 属性是向量的横向分量。

## 值

数，向右为正。单位由用到它的地方决定：[`initialVelocity`](../ui-spring-timing-parameters/initialvelocity.md) 里是「每秒走完全程的几倍」。

- 只读。给它赋值抛 `TypeError: dx is read-only: structs are values, assign a whole new one instead`。
- 值在构造时确定，之后不变。

## 示例

```js
const v = new CGVector(3, 4);
console.log(v.dx);
```

**结果**：输出 `3`。

## 对应的 iOS API

C 结构体的字段 `CGVector.dx`。

## 参见

- [`CGVector()`](constructor.md)：构造时给出这个字段
- [结构体](../structs.md)：所有结构体共同的规则：字段只读、写入时可以给普通对象、读出来是新对象
