---
type: reference
native: "android.content.res.Resources#getConfiguration"
---

# `Activity`：`configuration` 属性

**`configuration`** 只读属性是页面此刻的配置：屏幕朝向、页面能用的宽高、像素密度、字号缩放、深色模式、语言和文字方向。

## 值

一个 [`Configuration`](../configuration.md)。

- 只读。给它赋值抛 `TypeError`。
- 是读那一刻的快照：每次读都是新的一份，之后配置变了，已经读到的那份也不变。它的字段都只读。
- 配置变了，页面上派发 [`configurationchange`](configurationchange-event.md)，在回调里重新读这个属性。
- 页面销毁之后，读到的是销毁那一刻的配置，每次读还是新的一份。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const before = activity.configuration;
  activity.addEventListener('configurationchange', () => {
    const now = activity.configuration;
    if (now.isNightModeActive !== before.isNightModeActive) console.log('深色模式变了');
  });
});
```

**效果**：用户在系统设置里切深色模式时，控制台输出 `深色模式变了`。

## 对应的 Android API

`activity.getResources().getConfiguration()`。Java 拿到的对象可以改，这里是只读的快照。

## 参见

- [`Configuration`](../configuration.md)
- [`configurationchange`](configurationchange-event.md)
