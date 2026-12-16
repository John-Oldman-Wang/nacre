---
type: reference
native: "-[UIViewController viewDidLayoutSubviews]"
---

# `UIViewController`：`layout` 事件

**`layout`** 事件在页面的根视图完成一次子视图布局之后派发，但只在根视图大小（`bounds.size`）或安全区边距（`safeAreaInsets`）首次测量或相对上次派发发生变化时触发。

## 语法

```
page.addEventListener('layout', (event) => { })
```

## 事件对象

[`Event`](../event.md)。没有额外字段。

不能取消。

## 什么时候派发

- 在 UIKit 调完 `viewDidLayoutSubviews` 之后**当场同步**派发，此时子视图已经完成排版，可以读 `page.view.bounds` 和 `page.view.safeAreaInsets` 的最新值。
- 根视图尚未加载（`viewIfLoaded === null`）时不触发；按 `(view.bounds.size, view.safeAreaInsets)` 去重，每次尺寸或安全区改变才触发。
- 在页面上移除最后一个 `layout` 监听后去重记录重置。

## 示例

```js
const page = new UIViewController();
page.addEventListener('layout', () => {
  console.log('did layout:', page.view.bounds.width, page.view.safeAreaInsets.bottom);
});
```

**效果**：当页面首次完成布局、屏幕旋转或安全区变化时，输出根视图的最新宽度和底部安全区高度。

## 对应的 iOS API

覆写 `-[UIViewController viewDidLayoutSubviews]`。

## 参见

- [`beforelayout`](beforelayout-event.md)：子视图布局开始前派发
- [`UIView`：`layoutsubviews`](../ui-view/layoutsubviews-event.md)
