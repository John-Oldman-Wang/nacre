---
type: reference
native: "android.view.WindowInsets#getInsets"
---

# `WindowInsets`：`ime` 属性

**`ime`** 只读属性是软键盘占了窗口四条边的多少。软键盘是输入时从屏幕底下弹出来的键盘，Android 把它叫作输入法（IME）。

## 值

一个 [`Insets`](../insets.md)，四条边的单位是 [dp](../units.md)，可以是小数。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 键盘收起时，四条边都是 0。
- 键盘弹出时，`bottom` 是窗口底边到键盘上沿的距离。在 Pixel 6（Android 17，Gboard）上是 346.29 dp：窗口高 914.3 dp，键盘的上沿在 568 dp。切到表情面板时是 470.1 dp。
- `bottom` 从窗口底边算起，包括导航条那一截。内容已经按 [`systemBars`](systembars.md) 的底边留了内边距时，再往上挪 `ime.bottom − systemBars.bottom` 就到键盘上面。
- 横屏时 Gboard 铺满整个屏幕，不占边衬，`ime` 是 0（在 Pixel 6 上手动试的）。键盘在不在屏幕上，问 [`isVisible('ime')`](isvisible.md)。
- `WindowInsets` 是快照，这个值拿到之后不会变。键盘弹出、收起之后页面派发 [`windowinsetschange`](../activity/windowinsetschange-event.md)。

键盘弹出、收起有动画。动画一开始，读 [`activity.windowInsets`](../activity/windowinsets.md) 得到的就已经是终点的值，动画里每一帧的值要从 [`windowinsetsanimationprogress`](../activity/windowinsetsanimationprogress-event.md) 的事件里拿，见 [`WindowInsetsAnimation`](../window-insets-animation.md)。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    console.log(insets.ime.bottom > 0 ? '键盘弹出着' : '键盘收起着');
  });
});
```

**结果**：页面上有输入框时，点输入框弹出键盘，输出 `键盘弹出着`；收起键盘，输出 `键盘收起着`。

## 对应的 Android API

`WindowInsets.getInsets(WindowInsets.Type.ime())`。Java 返回整数像素，这里是 dp。Java 的 `isVisible(WindowInsets.Type.ime())` 是 [`isVisible('ime')`](isvisible.md)。

## 参见

- [跟着键盘移动界面](../../guides/keyboard.md)
- [`WindowInsetsAnimation`](../window-insets-animation.md)：键盘弹出、收起时逐帧的边衬
- [`softInputAdjust`](../activity/softinputadjust.md)：键盘弹出时系统推不推窗口
