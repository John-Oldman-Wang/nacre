---
type: reference
native: "android.animation.ObjectAnimator#ObjectAnimator()"
---

# `ObjectAnimator()` 构造函数

**`ObjectAnimator()`** 构造函数用一个 options 对象创建一个 [`ObjectAnimator`](../object-animator.md)。

## 语法

```
new ObjectAnimator({ target, propertyName, values })
new ObjectAnimator({ target, propertyName, values, duration, startDelay, interpolator, repeatCount, repeatMode, autoCancel })
```

### 参数

options 的每个成员也是同名的属性，取值、默认值和效果见各自的属性页。值是 `undefined` 的成员当成没写。

**`options.target`**

必填。要改的视图。可以是自由的视图，开始播放之前要放进页面。见 [`target`](target.md)。

**`options.propertyName`**

必填。要改的属性的名字，见 [`propertyName`](propertyname.md) 里的表。

**`options.values`**

必填。依次经过的值，至少一个，全部是数，用这个属性的单位：长度是 dp，角度是度，`alpha` 是 0 到 1。只有一个值时，从属性现在的值动到它。见 [`values`](values.md)。

**`options.autoCancel`**

开始播放时，要不要取消同一个视图、同一个属性上正在播的别的 `ObjectAnimator`。按 `Boolean()` 转换。不写是 `false`。见 [`autoCancel`](autocancel.md)。

**`options.duration`**、**`options.startDelay`**、**`options.interpolator`**、**`options.repeatCount`**、**`options.repeatMode`**

和 [`ValueAnimator()`](../value-animator/constructor.md) 一样。

### 返回值

一个新的 `ObjectAnimator`，还没开始播放。

### 异常

报错的开头都是 `Failed to construct 'ObjectAnimator': `，下面只写后半句。`ValueAnimator()` 的那些报错这里也有。

**`TypeError`**

- 没有 `target`：`required member target is undefined.`
- `target` 不是视图：`target: expected a View, got Object`。
- 没有 `propertyName`：`required member propertyName is undefined.`
- `propertyName` 不在表里：`propertyName has no value "backgroundColor"; expected one of: alpha / translationX / translationY / translationZ / scaleX / scaleY / rotation / rotationX / rotationY / elevation / scrollX / scrollY`。
- `values` 是颜色：`values: alpha takes numbers, not colors`（`alpha` 换成写的属性名）。

**`RangeError`**

- `propertyName` 是 `'alpha'`，`values` 里有不在 0 到 1 之间的数：`values: expected a number between 0 and 1, got 1.5`。

## 示例

```js
const card = new TextView();
const fadeOut = new ObjectAnimator({ target: card, propertyName: 'alpha', values: [1, 0], duration: 250 });
console.log(fadeOut.target === card, fadeOut.propertyName, fadeOut.autoCancel);
```

**结果**：控制台输出 `true alpha false`。`card` 还是自由的，建 animator 不要求它在页面上；放进页面之后才能 `start()`。

## 对应的 Android API

`ObjectAnimator.ofFloat(target, propertyName, values…)`、`ofInt()` 和一串 setter。JS 里一律用 `new` 加 options。

## 参见

- [`ObjectAnimator`](../object-animator.md)
- [`ValueAnimator()`](../value-animator/constructor.md)
