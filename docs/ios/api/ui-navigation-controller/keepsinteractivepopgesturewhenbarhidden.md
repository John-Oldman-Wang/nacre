---
type: reference
native: "Nacre UINavigationController.keepsInteractivePopGestureWhenBarHidden"
---

# `UINavigationController`：`keepsInteractivePopGestureWhenBarHidden` 属性

**`keepsInteractivePopGestureWhenBarHidden`** 属性决定导航条藏起来时，系统自带的右滑返回手势是否仍然有效。

## 值

布尔值，默认值是 `false`。

- 设为 `false` 时，遵循 UIKit 默认行为：一旦用 [`isNavigationBarHidden`](isnavigationbarhidden.md) 或 [`setNavigationBarHidden()`](setnavigationbarhidden.md) 藏起导航条，系统自带的返回手势就不认出，无法右滑返回。
- 设为 `true` 时，即使导航条被藏起，只要栈里超过一页，且对应手势（[`interactivePopGestureRecognizer`](interactivepopgesturerecognizer.md) 或 iOS 26+ 的 [`interactiveContentPopGestureRecognizer`](interactivecontentpopgesturerecognizer.md)）本身是启用的，就依然可以右滑返回。
- 如果还在该识别器上监听了 [`beforebegin`](../ui-gesture-recognizer/beforebegin-event.md)，只有监听器和手势规则都放行时手势才开始；只靠它在某一次阻止返回时，仍然可以通过 `event.preventDefault()` 拦下。
- 如果栈里只有一页（在根页面上），即使设成 `true`，手势也不会开始，避免栈底错位或界面卡死。

## 示例

```js
const nav = new UINavigationController(rootPage);
nav.isNavigationBarHidden = true;
nav.keepsInteractivePopGestureWhenBarHidden = true;
```

**效果**：导航条藏起来之后，推入下一页依然可以从左边缘（或内容区，iOS 26 起）右滑返回。

## 对应的 iOS API

没有对应的系统属性。原生 UIKit 里在隐藏导航条时通常要把 `interactivePopGestureRecognizer.delegate` 设为自己来实现；这里由运行时在开启此开关时接管判断（同时在栈只剩一页时禁止开始）。

## 参见

- [`isNavigationBarHidden`](isnavigationbarhidden.md)
- [`interactivePopGestureRecognizer`](interactivepopgesturerecognizer.md)
- [`interactiveContentPopGestureRecognizer`](interactivecontentpopgesturerecognizer.md)
- [`UIGestureRecognizer`：`beforebegin`](../ui-gesture-recognizer/beforebegin-event.md)
