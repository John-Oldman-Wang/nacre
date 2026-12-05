---
type: reference
native: android.content.res.Configuration
status: partial
---

# `Configuration`

**`Configuration`** 是一个页面此刻的配置：屏幕朝向、页面能用的宽高、像素密度、字号缩放、深色模式、语言和文字方向。从页面的 [`configuration`](activity/configuration.md) 读到。

配置（configuration）是系统给每个页面的一组环境参数。用户转屏、分屏、切深色模式、改字号、换语言时，它会变。

**`Configuration` 是一份快照**：读 `activity.configuration` 得到的是那一刻的值，之后系统的配置变了，这个对象也不变。每次读 `activity.configuration` 都是新的一份。配置变了，页面上派发 [`configurationchange`](activity/configurationchange-event.md)，在回调里重新读。

配置变化不会重建页面：页面、它的内容和 JS 里的状态都还在，只多一个事件。

## 构造函数

不能用 `new` 创建。`new Configuration()` 抛 `TypeError: Illegal constructor: Configuration is given by the system`。

## 实例属性

全部只读。给任何一个赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`orientation`](configuration/orientation.md) <small>只读</small> | 屏幕朝向：`'portrait'`、`'landscape'` |
| [`screenWidth`](configuration/screenwidth.md) <small>只读</small> | 页面能用的宽度，单位 dp |
| [`screenHeight`](configuration/screenheight.md) <small>只读</small> | 页面能用的高度，单位 dp |
| [`smallestScreenWidth`](configuration/smallestscreenwidth.md) <small>只读</small> | 横竖两种朝向下宽度较小的那个，单位 dp |
| [`density`](configuration/density.md) <small>只读</small> | 1 dp 是几个像素 |
| [`fontScale`](configuration/fontscale.md) <small>只读</small> | 用户设置的字号缩放，默认 1 |
| [`isNightModeActive`](configuration/isnightmodeactive.md) <small>只读</small> | 是不是深色模式 |
| [`locales`](configuration/locales.md) <small>只读</small> | 用户的语言，最想用的排第一 |
| [`layoutDirection`](configuration/layoutdirection.md) <small>只读</small> | 文字方向：`'ltr'`、`'rtl'` |

属性在原型上，不在对象自己身上：`Object.keys(configuration)` 和 `{ ...configuration }` 拿不到它们，要直接读。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const c = activity.configuration;
  console.log(c.orientation, c.screenWidth, c.screenHeight, c.density, c.fontScale, c.locales.join(','));

  activity.addEventListener('configurationchange', () => {
    console.log('深色模式', activity.configuration.isNightModeActive);
  });
});
```

**效果**：在 Pixel 6（Android 17，语言设为简体中文）上竖着拿，页面建好时输出 `portrait 411 914 2.625 1 zh-Hans-CN`。在系统设置里打开深色模式，输出 `深色模式 true`。

## 对应的 Android API

`android.content.res.Configuration`，在页面上是 `activity.getResources().getConfiguration()`。和 Java 不同的是：

| Java | JS |
| --- | --- |
| `screenWidthDp`、`screenHeightDp`、`smallestScreenWidthDp` | `screenWidth`、`screenHeight`、`smallestScreenWidth`，系统说「没有定」（`*_UNDEFINED`）时是 `null` |
| `densityDpi`（每英寸的点数） | `density`（1 dp 是几个像素，等于 `densityDpi / 160`） |
| `orientation`、`getLayoutDirection()` 的整数常量 | 字符串 |
| `getLocales()`（`LocaleList`） | `locales`，BCP 47 写法的字符串数组 |
| 页面的 `onConfigurationChanged(newConfig)` | 页面上的 [`configurationchange`](activity/configurationchange-event.md)，不带新配置，在回调里重新读 |

Java 的 `Configuration` 字段可以改，这里全部只读。

## 参见

- [`activity.configuration`](activity/configuration.md)
- [`configurationchange`](activity/configurationchange-event.md)
- [处理页面和它的生命周期](../guides/activities.md)
- [单位](units.md)
