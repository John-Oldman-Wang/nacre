---
type: reference
native: "android.view.ViewGroup#removeView"
---

# `ViewGroup`：`removeView()` 方法

**`removeView()`** 方法把一个子视图从容器里拿掉。拿掉的视图变回自由的，可以再放到别处。

## 语法

```
removeView(child)
```

### 参数

**`child`**

要拿掉的视图。必须是这个容器的直接子视图，子视图的子视图不算。

### 返回值

无（`undefined`）。

### 异常

**`TypeError`**

- 不传参数：`Failed to execute 'removeView' on 'ViewGroup': 1 argument required, but only 0 present.`
- `child` 不是视图：`Failed to execute 'removeView' on 'ViewGroup': parameter 1 is not of type 'View'.`

**`DOMException`（`NotFoundError`）**

- `child` 不是这个容器的子视图（包括子视图的子视图、已经拿掉过的）：`Failed to execute 'removeView' on 'ViewGroup': the view is not a child of this view`

## 说明

拿掉之后：

- `child` 的 [`parent`](../view/parent.md) 是 `null`，容器的 [`children`](children.md) 里没有它了。
- 容器在页面上时，`child` 和它的整棵子树从页面上拿下来：[`activity`](../view/activity.md) 读到 `null`，[`frame`](../view/frame.md) 这类排版结果读到 `null`。
- 它们的状态和监听器都留着。拿下来时还能接着写状态，再放进页面之后照写的生效，监听器也照样收到事件。
- `child` 自己的子视图不动，还在它下面。

只是想把视图挪到别的容器，直接对新容器调 [`addView()`](addview.md)，不用先拿掉。只是想暂时不显示，写 [`visibility`](../view/visibility.md)：`'gone'` 不占地方，`'invisible'` 占着地方不显示。

## 示例

```js
const list = new LinearLayout();
const banner = new TextView();
banner.text = '网络断开了';
list.addView(banner);
list.removeView(banner);
console.log(banner.parent, list.children.length);
try {
  list.removeView(banner);
} catch (err) {
  console.log(err instanceof DOMException && err.name);
}
```

**结果**：控制台先输出 `null 0`，再输出 `NotFoundError`：已经拿掉了，再拿一次抛。

```js
application.addEventListener('activitycreate', (e) => {
  const root = new FrameLayout();
  const tip = new TextView();
  tip.text = '第一次打开';
  root.addView(tip);
  e.activity.contentView = root;
  root.removeView(tip);
  tip.text = '欢迎回来';
  console.log(tip.activity);
  root.addView(tip);
  console.log(tip.activity === e.activity, tip.text);
});
```

**结果**：控制台先输出 `null`，再输出 `true 欢迎回来`。屏幕上显示的是「欢迎回来」。

## 对应的 Android API

`ViewGroup.removeView(View)`。Java 拿掉一个不是子视图的视图什么都不做；这里抛 `NotFoundError`。Java 的 `removeViewAt(int)` 写成 `removeView(group.children[i])`。

## 参见

- [`removeAllViews()`](removeallviews.md)：拿掉全部子视图
- [`addView()`](addview.md)：加子视图
- [原生类](../native-classes.md#视图建出来是自由的)：自由和挂上
