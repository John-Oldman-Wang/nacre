---
type: reference
native: android.graphics.Insets
status: partial
---

# `Insets`

**`Insets`** 表示一个矩形的四条边各往里占了多少：[`left`](insets/left.md)、[`top`](insets/top.md)、[`right`](insets/right.md)、[`bottom`](insets/bottom.md)。单位是 [dp](units.md)，可以是小数。

`Insets` 由运行时交给 JS，出现在两处：

- [`WindowInsets`](window-insets.md) 的每一项：状态栏、导航条、键盘等各占了窗口的哪几条边。
- [`WindowInsetsAnimation`](window-insets-animation.md) 的 [`lowerBound`](window-insets-animation/lowerbound.md) 和 [`upperBound`](window-insets-animation/upperbound.md)：一次动画里边衬最小和最大到多少。

它是一份快照：四个数在拿到时就定了，之后不会变。要新的值，从页面再读一次。

四条边是屏幕上的左、上、右、下，不随语言的书写方向变。写进 `paddingStart`、`paddingEnd` 这类按起止区分的属性时，从右往左写的语言里 start 是右边，见[单位](units.md#左右和起止)。

**继承关系**：`Insets` 不继承别的类。

## 构造函数

不能用 `new` 创建。`new Insets()` 抛 `TypeError: Illegal constructor: Insets is given by the system`。

## 实例属性

下面的属性都是只读的，给它们赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`left`](insets/left.md) <small>只读</small> | 左边占了多少，dp |
| [`top`](insets/top.md) <small>只读</small> | 上边占了多少，dp |
| [`right`](insets/right.md) <small>只读</small> | 右边占了多少，dp |
| [`bottom`](insets/bottom.md) <small>只读</small> | 下边占了多少，dp |

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    const bars = insets.systemBars;
    console.log(bars.left, bars.top, bars.right, bars.bottom);
  });
});
```

**结果**：在 Pixel 6（Android 17）上竖屏启动时，输出的四个数依次是 0、约 48.76、0、24。

## 对应的 Android API

`android.graphics.Insets`。Java 的四个字段 `left`、`top`、`right`、`bottom` 是整数像素；JS 里是 dp，已经按页面的密度换算好，可以是小数。

## 参见

- [`WindowInsets`](window-insets.md)：窗口边衬的每一项都是 `Insets`
- [`WindowInsetsAnimation`](window-insets-animation.md)：动画的上界和下界
- [单位](units.md)：dp
