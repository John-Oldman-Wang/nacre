---
type: reference
native: UIPopoverPresentationController.permittedArrowDirections
---

# `UIPopoverPresentationController`：`permittedArrowDirections` 属性

**`permittedArrowDirections`** 属性是气泡的箭头可以朝哪几个方向。系统在这几个方向里挑一个放得下的，气泡的位置跟着变。

## 值

字符串数组，每一项是下面的一个方向：

| 取值 | 效果 |
| --- | --- |
| `'up'` | 箭头朝上，气泡在来源下面 |
| `'down'` | 箭头朝下，气泡在来源上面 |
| `'left'` | 箭头朝左，气泡在来源右边 |
| `'right'` | 箭头朝右，气泡在来源左边 |

- 可读，可写。
- 默认值是四个方向都有。带动画弹出时，系统先放在来源上面，放不下换别的方向；不带动画弹出时，由系统挑上面还是下面，两种都实测到过。
- 写过导航条上的按钮当 [`sourceItem`](sourceitem.md) 之后，读出来是空数组，之后再写不生效，把 `sourceItem` 清掉也一样。
- 读出来总是按 `'up'`、`'down'`、`'left'`、`'right'` 的顺序，和写进去的顺序无关。
- 空数组是不要箭头：气泡盖在来源上。
- 从导航条上的按钮弹出时没有箭头，这个属性不起作用。
- 变化时不派发事件：它只有 App 自己能改。

### 写错时

- 给的不是数组：抛 `TypeError: permittedArrowDirections must be an array of direction names, got "up"`。
- 数组里有不认识的名字：不抛异常，整次写入不生效，属性保持原来的值，控制台输出一条警告，列出所有可用的值：

```
[Nacre] permittedArrowDirections has no value "sideways"; expected one of: …, ignored
```

## 示例

```js
const sheet = UIAlertController.alertControllerWithTitle(null, { preferredStyle: 'actionSheet' });
const popover = sheet.popoverPresentationController;
if (popover) {
  popover.permittedArrowDirections = ['up'];
  console.log(popover.permittedArrowDirections.join(', '));
}
```

**效果**：控制台输出 `up`。给了来源再弹出来，菜单出现在来源下面，箭头朝上。

## 对应的 iOS API

`UIPopoverPresentationController.permittedArrowDirections`。`UIPopoverArrowDirectionUp` 写成 `'up'`，几个方向写成数组；`UIPopoverArrowDirectionAny` 写成四个方向的数组。

## 参见

- [`canOverlapSourceViewRect`](canoverlapsourceviewrect.md)：放不下时能不能盖住来源
