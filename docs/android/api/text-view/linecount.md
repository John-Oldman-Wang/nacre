---
type: reference
native: "android.widget.TextView#getLineCount"
---

# `TextView`：`lineCount` 属性

**`lineCount`** 只读属性是文字排版之后排出了几行。

## 值

整数，或者 `null`。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 视图自由时是 `null`。放进页面之后、排过第一次版之前也是 `null`。从页面上拿下来又变回 `null`。
- 算进了文字里的 `\n` 换行和宽度放不下时的自动换行。
- 不超过 [`maxLines`](maxlines.md)：三行文字写 `maxLines = 2`，读到 `2`。
- 不算 [`minLines`](minlines.md) 撑出来的空行：一行文字写 `minLines = 2`，读到 `1`。
- 改了文字、字号、宽度之后，要等系统重新排版才变成新的值。视图的大小因此变了时派发 [`layoutchange`](../view/layoutchange-event.md)，在它的回调里读。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const root = new LinearLayout();
  root.orientation = 'vertical';
  const body = new TextView();
  body.text = '第一行\n第二行\n第三行';
  console.log(body.lineCount);
  body.addEventListener('layoutchange', () => {
    console.log(body.lineCount);
  });
  root.addView(body);
  e.activity.contentView = root;
});
```

**结果**：控制台先输出 `null`（还没放进页面），排版之后输出 `3`。

```js
const tip = new TextView();
tip.text = '一段可能很长的提示文字';
tip.maxLines = 3;
tip.addEventListener('layoutchange', () => {
  if (tip.lineCount === 3) console.log('提示可能被截断了');
});
```

**效果**：`tip` 放进页面、排版之后正好排满 3 行时，控制台输出 `提示可能被截断了`。

## 对应的 Android API

`TextView.getLineCount()`。Java 在排版之前返回 0；JS 里是 `null`，和排出 0 行区分开。

## 参见

- [`maxLines`](maxlines.md)：最多显示几行
- [`baseline`](baseline.md)：第一行的基线位置
- [`layoutchange`](../view/layoutchange-event.md)：排版后位置或大小变了
