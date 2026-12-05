---
type: reference
native: "android.view.View#setContentDescription"
---

# `View`：`contentDescription` 属性

**`contentDescription`** 属性是读屏念的**名字**：这个视图是什么。读屏（TalkBack）是 Android 自带的屏幕阅读器，给看不清屏幕的用户用；它停在一个视图上时，先念这个视图的名字。

只有图标、没有文字的按钮一定要设它，否则读屏没有字可念。

## 值

字符串，或者 `null`。

- 可读：是。读回的是写进去的值。
- 可写：是。视图自由时也能写，放进页面时交给系统。
- 默认值：`null`，没有名字。
- 不是空串的名字会让读屏停在这个视图上：[`importantForAccessibility`](importantforaccessibility.md) 是 `'auto'` 时，有名字的视图算作一个停留点，哪怕它不能点、也没有文字。名字清掉（写 `null` 或 `''`）之后，又由系统决定停不停。这两条在 Pixel 6（Android 17）的读屏结构里验过。
- 名字说它是什么（「刷新余额」），不写「按钮」这类类型。
- TalkBack 实际怎么念，**未在真机验证**（没有开着读屏听过）。

### 写错时

不报错。值按 `String()` 转成字符串：写 `5` 读回 `'5'`。`null` 和 `undefined` 得到 `null`。

## 示例

```js
const refresh = new ImageView();
refresh.layout = { width: 48, height: 48 };
refresh.contentDescription = '刷新余额';
refresh.addEventListener('click', () => {
  console.log('刷新');
});
console.log(refresh.contentDescription);
```

**结果**：控制台输出 `刷新余额`。放进页面后，读屏停在这个图标上时念「刷新余额」。念出来的样子**未在真机验证**。

## 对应的 Android API

`View.setContentDescription(CharSequence)` 和 `getContentDescription()`。Java 设名字时会顺手把 `importantForAccessibility` 从 `AUTO` 改成 `YES`、清掉名字时不改回来；这里读回的 `importantForAccessibility` 一直是 JS 写的值，名字清掉之后读屏也不再停在这个空视图上。

## 参见

- [`stateDescription`](statedescription.md)：念在名字后面的状态
- [`importantForAccessibility`](importantforaccessibility.md)：读屏停不停
- [让读屏念对你的界面](../../guides/accessibility.md)
