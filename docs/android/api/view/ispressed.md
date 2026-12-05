---
type: reference
native: "android.view.View#setPressed"
---

# `View`：`isPressed` 属性

**`isPressed`** 属性表示视图是不是处在按下态：手指正按在能点或能长按的视图上。

## 值

布尔值。

- 可读：是。
- 可写：是。视图自由时也能写。
- 默认值：`false`。
- 系统也会改它：手指按住能点或能长按的视图时，系统把它设成 `true`，松手后改回 `false`。所以视图在页面上时，读到的是系统当前的值，不一定是上一次写进去的值。
- 挂着时写进去，马上读到写进去的值；之后系统可以再改它。比如写 `true` 之后点一下这个视图，松手后读到 `false`。
- 从页面拿下来的那一刻，记下当时的值，之后读到的是它；视图自由时写进去的值，放回页面时设给系统。
- 在 [`longclick`](longclick-event.md) 的监听器里读，手指还按着，读到 `true`。

### 写错时

没有写错的情况：写进去的值按 `Boolean()` 转换。写 `1` 得到 `true`，写 `''`、`null` 得到 `false`，写字符串 `'false'` 得到 `true`。

## 示例

```js
const item = new TextView();
item.text = '长按删除';
item.addEventListener('longclick', () => {
  console.log(item.isPressed);
});
```

**效果**：`item` 放进页面后，按住它，控制台输出 `true`：长按时手指还按着。

```js
const row = new TextView();
row.text = '选中';
row.isPressed = true;
console.log(row.isPressed);
```

**结果**：控制台输出 `true`。`row` 放进页面时，系统那边也设成按下态。

## 对应的 Android API

`View.setPressed(boolean)`、`View.isPressed()`，合成了一个可读写的属性。

## 参见

- [`isClickable`](isclickable.md)、[`isLongClickable`](islongclickable.md)
- [`ViewConfiguration.pressedStateDuration`](../view-configuration/pressedstateduration.md)：轻点之后按下态显示多久
- [响应触摸和手势](../../guides/touch.md#按下时改变外观)
