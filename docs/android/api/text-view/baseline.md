---
type: reference
native: "android.widget.TextView#getBaseline"
---

# `TextView`：`baseline` 属性

**`baseline`** 只读属性是排版之后，第一行文字的基线到视图顶边的距离，单位是 dp。基线是一行文字排列时所依的那条水平线：`a`、`x` 这类字母的底部落在它上面，`g`、`y` 的下半部分伸到它下面。

## 值

数，或者 `null`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 视图自由时是 `null`。放进页面之后、排过第一次版之前也是 `null`。从页面上拿下来又变回 `null`。
- 从视图的顶边量起，算进了 [`paddingTop`](../view/paddingtop.md)。
- 写了 [`firstBaselineToTopHeight`](firstbaselinetotopheight.md) 时，它约等于写的数，差别不到 1 像素。
- 改了字号、字体、内边距之后，要等系统重新排版才变成新的值。视图的大小因此变了时派发 [`layoutchange`](../view/layoutchange-event.md)，在它的回调里读。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const root = new LinearLayout();
  root.orientation = 'vertical';
  const price = new TextView();
  price.text = '¥ 128';
  price.textSize = 28;
  price.addEventListener('layoutchange', () => {
    const frame = price.frame;
    const baseline = price.baseline;
    if (frame === null || baseline === null) return;
    console.log('基线在视图顶边往下 ' + baseline + ' dp，离底边 ' + (frame.height - baseline) + ' dp');
  });
  root.addView(price);
  e.activity.contentView = root;
});
```

**结果**：排版之后，控制台输出第一行基线到顶边和到底边的距离，两个都大于 0。

要让一段文字的基线和别的视图对齐时，读这个值算出位置；要直接把基线定在某个位置，写 `firstBaselineToTopHeight`。

## 对应的 Android API

`TextView.getBaseline()`。Java 返回像素，排版之前返回 -1；JS 里是 dp，排版之前是 `null`。

## 参见

- [`firstBaselineToTopHeight`](firstbaselinetotopheight.md)：把第一行的基线定在离顶边多远
- [`lastBaselineToBottomHeight`](lastbaselinetobottomheight.md)：把最后一行的基线定在离底边多远
- [`lineCount`](linecount.md)：排出了几行
