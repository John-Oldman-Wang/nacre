---
type: reference
native: "android.view.ViewConfiguration#get"
---

# `Activity`：`viewConfiguration` 属性

**`viewConfiguration`** 只读属性是这个页面判断触摸手势用的阈值：手指移动多远算拖动、松手多快算快速滑动这些距离和速度。距离和速度按页面的屏幕密度换算，所以从页面读。

## 值

一个 [`ViewConfiguration`](../view-configuration.md)。距离的单位是 [dp](../units.md)，速度是 dp/秒。

- 可读：是。每次读是一份新的、冻结的快照：两次读到的不是同一个对象。快照里的字段只读，给它们赋值抛 `TypeError`。
- 可写：否。给它赋值抛 `TypeError`。
- 页面销毁之后照样能读，得到的是销毁那一刻的值，每次读仍然是一份新的快照。
- 值变了时没有事件。要用的时候再读，不要读一次一直存着。
- 时限（按住多久算长按、两下隔多久算双击）不在这里，是类上的静态属性，比如 [`ViewConfiguration.longPressTimeout`](../view-configuration/longpresstimeout.md)。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const config = e.activity.viewConfiguration;
  console.log(config.touchSlop, config.maximumFlingVelocity, config === e.activity.viewConfiguration);
});
```

**结果**：在 Pixel 6（Android 17）上输出 `8 8000 false`：手指移动超过 8 dp 算拖动，快速滑动最快 8000 dp/秒；两次读到的不是同一个对象。

## 对应的 Android API

`ViewConfiguration.get(context)`，`context` 是这个页面。Java 的 `getScaled…()` 返回像素；这里每次是一份新的快照，字段是 dp 和 dp/秒，去掉了 `getScaled` 前缀。

## 参见

- [`ViewConfiguration`](../view-configuration.md)
- [响应触摸和手势](../../guides/touch.md#用系统的阈值)
