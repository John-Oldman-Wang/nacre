---
type: reference
native: "android.widget.ImageView#setBaselineAlignBottom"
---

# `ImageView`：`baselineAlignBottom` 属性

**`baselineAlignBottom`** 属性表示是否把视图的底边当成图的基线。在按基线对齐的横排里，图的底边落在旁边文字的基线上，和字母一样坐在这条线上。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写，放进页面之后生效。
- 默认值：`false`。
- `true`：底边就是基线，以它为准，不看 [`baseline`](baseline.md)。实测：横排的 [`LinearLayout`](../linear-layout.md) 里，图的底边落在旁边文字的基线上。
- `false`：基线是 `baseline` 写的位置；`baseline` 是 `null` 时图没有基线。
- 只有 JS 自己会改它，所以没有变化事件。

### 写错时

没有写错的情况：写进去的值按 `Boolean()` 转换。写 `1` 得到 `true`，写 `''`、`null` 得到 `false`，写字符串 `'false'` 得到 `true`。

## 示例

```js
const row = new LinearLayout();
const label = new TextView();
label.text = '新消息';
label.textSize = 20;
const dot = new ImageView();
dot.drawable = new ColorDrawable('#ff3b30');
dot.layout = { width: 8, height: 8 };
dot.baselineAlignBottom = true;
row.addView(label);
row.addView(dot);
console.log(dot.baselineAlignBottom);
```

**结果**：控制台输出 `true`。`row` 放进页面后，红点的底边落在「新消息」的基线上。

## 对应的 Android API

`ImageView.setBaselineAlignBottom(boolean)` 和 `getBaselineAlignBottom()`。

## 参见

- [`baseline`](baseline.md)：基线到顶边的距离
- [`LinearLayout`：`isBaselineAligned`](../linear-layout/isbaselinealigned.md)：横排是否按基线对齐
