---
type: reference
native: UIPopoverPresentationController.sourceView
---

# `UIPopoverPresentationController`：`sourceView` 属性

**`sourceView`** 属性是页面从哪个视图弹出。通常写用户点的那个按钮。

## 值

[`UIView`](../ui-view.md)，或者 `null`。

- 可读，可写。
- 默认值是 `null`：没有来源。
- 写了一个视图，气泡出现在这个视图旁边，箭头指着它。指向视图里的哪一块由 [`sourceRect`](sourcerect.md) 决定，默认是整个视图。
- 视图必须在屏幕上。不在的话不报错，气泡出现在屏幕左上角。
- 导航条上的按钮不是视图，写进 [`sourceItem`](sourceitem.md)。
- 分享面板只认贴着屏幕底边的视图（按钮底边离安全区底边 40 pt 以内）。别的视图写进去，系统当场丢掉，读回 `null`。
- 变化时不派发事件：系统只在写入的那一刻丢掉来源，其余时候它只有 App 自己能改。

### 写错时

- 给的不是原生对象：抛 `TypeError: sourceView needs a native object or null, got "按钮"`。
- 给的是原生对象，但不是视图：抛 `TypeError: sourceView needs a UIView or null`。

值保持不变。

## 示例

```js
const more = UIButton.buttonWithType('system');
const sheet = UIAlertController.alertControllerWithTitle(null, { preferredStyle: 'actionSheet' });
const popover = sheet.popoverPresentationController;
if (popover) {
  popover.sourceView = more;
  console.log(popover.sourceView === more);
}
```

**结果**：控制台输出 `true`。`more` 在屏幕上时把 `sheet` 弹出来，菜单出现在 `more` 旁边。

## 对应的 iOS API

`UIPopoverPresentationController.sourceView`。

## 参见

- [`sourceRect`](sourcerect.md)：指向视图里的哪一块
- [`sourceItem`](sourceitem.md)：从导航条上的按钮弹出
