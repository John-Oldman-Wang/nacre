---
type: reference
native: UIPopoverPresentationController.sourceRect
---

# `UIPopoverPresentationController`：`sourceRect` 属性

**`sourceRect`** 属性是气泡指向 [`sourceView`](sourceview.md) 里的哪一块。

## 值

[`CGRect`](../structs.md)，或者 `null`。坐标在 `sourceView` 自己的坐标系里，单位是 [pt](../units.md)。

- 可读，可写。写入时也收带 `x`、`y`、`width`、`height` 四个字段的普通对象，读出来总是 `CGRect`。
- 默认值是 `null`：指向整个 `sourceView`。`sourceView` 的大小变了，气泡跟着调整。
- 写了一个矩形，气泡指向这个矩形。比如 `sourceView` 是一整个页面的视图，用它指向页面上的某一个点。
- 没有 `sourceView` 时它不起作用。
- 变化时不派发事件：它只有 App 自己能改。

### 写错时

- 给的不是对象：抛 `TypeError: sourceRect needs an object with all of: x, y, width, height`。
- 缺字段，或者字段不是有限数：抛 `TypeError: sourceRect is missing y, or it is not a finite number`（报错里是第一个有问题的字段）。

值保持不变。

## 示例

```js
const page = new UIViewController();
const sheet = UIAlertController.alertControllerWithTitle(null, { preferredStyle: 'actionSheet' });
const popover = sheet.popoverPresentationController;
if (popover) {
  popover.sourceView = page.view;
  popover.sourceRect = new CGRect(180, 400, 10, 10);
  console.log(String(popover.sourceRect));
}
```

**结果**：控制台输出 `CGRect(180, 400, 10, 10)`。把 `sheet` 从 `page` 弹出来，气泡指向页面上 (180, 400) 处那个 10×10 pt 的小方块。

## 对应的 iOS API

`UIPopoverPresentationController.sourceRect`。`CGRectNull` 写成 `null`。

## 参见

- [`sourceView`](sourceview.md)
