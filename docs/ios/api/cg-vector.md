---
type: reference
native: CGVector
status: partial
---

# `CGVector`

**`CGVector`** 表示平面上的一个向量：横向分量 `dx` 和纵向分量 `dy`。单位由用到它的地方决定。

[`UISpringTimingParameters`](ui-spring-timing-parameters.md) 的初速度 [`initialVelocity`](ui-spring-timing-parameters/initialvelocity.md) 是一个 `CGVector`，它的单位是「每秒走完全程的几倍」。

字段只读，要改就整体换一个新的；写入接受结构体的地方时也可以给字段齐全的普通对象；每次读属性得到一个新对象。这几条对所有结构体都成立，见[结构体](structs.md)。

**继承关系**：没有。`CGVector` 是普通的 JS 类，不继承 `NSObject`，也不是 `EventTarget`。

## 构造函数

[`CGVector()`](cg-vector/constructor.md)

用两个分量创建一个向量。不给的参数是 0。

## 实例属性

| 属性 | 说明 |
| --- | --- |
| [`dx`](cg-vector/dx.md) <small>只读</small> | 横向分量 |
| [`dy`](cg-vector/dy.md) <small>只读</small> | 纵向分量 |

## 示例

```js
const spring = new UISpringTimingParameters({
  dampingRatio: 0.8,
  initialVelocity: new CGVector(0, 2),
});
console.log(String(spring.initialVelocity));
```

**效果**：控制台输出 `CGVector(0, 2)`。

## 对应的 iOS API

| ObjC | JS |
| --- | --- |
| `CGVectorMake(0, 2)` | `new CGVector(0, 2)` |

## 参见

- [结构体](structs.md)：所有结构体共同的规则，以及转成字符串和 JSON
- [`UISpringTimingParameters`](ui-spring-timing-parameters.md)：用它表示弹簧的初速度
