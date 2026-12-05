---
type: reference
native: "android.view.View#getLeft"
---

# `View`：`frame` 属性

**`frame`** 只读属性是系统排版之后视图的位置和大小：左上角相对父视图左上角的坐标，加上宽和高，单位都是 [dp](../units.md)。

## 值

一个冻结的对象 `{ x, y, width, height }`，或者 `null`。

| 字段 | 含义 |
| --- | --- |
| `x` | 视图的左边离父视图左边多远，dp |
| `y` | 视图的顶边离父视图顶边多远，dp |
| `width` | 视图的宽，dp |
| `height` | 视图的高，dp |

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。读到的对象是冻结的，改它的字段也抛 `TypeError`。
- 视图自由时是 `null`。
- 刚放进页面、系统还没排过版时也是 `null`：系统在当前这段 JS 执行完之后才排版。监听 [`layoutchange`](layoutchange-event.md)，事件来了再读。
- 从页面上拿下来之后又是 `null`。
- 坐标原点是父视图的左上角，x 向右、y 向下增大，从右往左写的语言里也是这样。父视图的内边距不影响原点：`x` 是从父视图的左边算起，不是从内边距里面算起。页面的 [`contentView`](../activity/contentview.md) 没有父视图，它的 `x`、`y` 相对页面的内容区域。
- 值是系统排出来的像素数除以页面的密度，不取整，可能带小数：在 Pixel 6（420 dpi，1 dp 是 2.625 像素）上，宽写 100 dp 的视图排成 263 像素，`frame.width` 读到 100.19。
- 是排版给的位置，不含 [`translationX`](translationx.md)、[`scaleX`](scalex.md)、[`rotation`](rotation.md) 这些变换：动画改了平移，`frame` 不变。
- 每次读都问系统一次，得到一个新的对象。值变了时派发 [`layoutchange`](layoutchange-event.md)。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const root = new FrameLayout();
  const box = new View();
  box.layout = { width: 120, height: 80, gravity: ['centerHorizontal', 'centerVertical'] };
  root.addView(box);
  e.activity.contentView = root;
  console.log(box.frame);
  box.addEventListener('layoutchange', () => {
    const f = box.frame;
    if (f === null) return;
    console.log(f.width, f.height);
  });
});
```

**结果**：控制台先输出 `null`（还没排版），排完版之后输出 `120 80`。`box` 在页面正中。

## 对应的 Android API

`View.getLeft()`、`getTop()`、`getWidth()`、`getHeight()`，四个合成一个对象，单位从像素换成 dp。Java 在第一次排版之前给 0；这里是 `null`，`frame !== null` 就表示已经排过版，相当于 Java 的 `isLaidOut()`。

## 参见

- [`layoutchange`](layoutchange-event.md)：位置或大小变了
- [`locationInWindow`](locationinwindow.md)、[`locationOnScreen`](locationonscreen.md)：在窗口里、屏幕上的位置
- [`measure()`](measure.md)：不排版，按条件量一次
- [运行时怎么工作](../how-it-works.md#js-和界面在同一个线程上)：排版什么时候发生
