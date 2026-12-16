---
type: reference
native: "-[UIViewController viewWillLayoutSubviews]"
---

# `UIViewController`：`beforelayout` 事件

**`beforelayout`** 事件在页面的根视图即将布局子视图时派发，且只在根视图的大小（`bounds.size`）或安全区边距（`safeAreaInsets`）首次测量或相对上次派发发生变化时触发。

## 语法

```
page.addEventListener('beforelayout', (event) => { })
```

## 事件对象

[`Event`](../event.md)。没有额外字段。

不能取消。

## 什么时候派发

- 在 UIKit 调完 `viewWillLayoutSubviews` 之后**当场同步**派发，此时子视图还没有重新排版，可以在这个时机调整约束或边距。
- 根视图尚未加载（`viewIfLoaded === null`）时不触发；按 `(view.bounds.size, view.safeAreaInsets)` 去重，每次尺寸或安全区改变才触发。
- 在页面上移除最后一个 `beforelayout` 监听后去重记录重置。

## 示例

```js
const page = new UIViewController();
page.addEventListener('beforelayout', () => {
  console.log('will layout:', page.view.bounds.width, page.view.bounds.height);
});
```

**效果**：当页面首次布局、屏幕旋转或安全区变化时，输出根视图当时的宽高。

## 对应的 iOS API

覆写 `-[UIViewController viewWillLayoutSubviews]`。

## 参见

- [`layout`](layout-event.md)：根视图完成子视图布局之后派发
- [`UIView`：`layoutsubviews`](../ui-view/layoutsubviews-event.md)
