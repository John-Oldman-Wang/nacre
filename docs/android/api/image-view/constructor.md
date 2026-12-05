---
type: reference
native: "android.widget.ImageView#ImageView(Context)"
---

# `ImageView()` 构造函数

**`ImageView()`** 构造函数创建一个自由的 [`ImageView`](../image-view.md)：什么都不显示，还不属于任何页面。

## 语法

```
new ImageView()
```

### 参数

无。多传的参数被忽略。

### 返回值

一个新的 `ImageView`。它的每个属性都是默认值：[`drawable`](drawable.md) 是 `null`，[`scaleType`](scaletype.md) 是 `'fitCenter'`；`activity` 和 `parent` 是 `null`。

### 异常

无。

## 说明

建出来的视图是[自由](../native-classes.md#视图建出来是自由的)的：可以写 `drawable`、`scaleType`，加监听器，加进别的视图；放进页面之后才在屏幕上显示。

## 示例

```js
const photo = new ImageView();
photo.layout = { width: 120, height: 120 };
photo.scaleType = 'centerCrop';
console.log(photo.activity, photo.drawable, photo.scaleType);
```

**结果**：控制台输出 `null null centerCrop`。

## 对应的 Android API

`new ImageView(context)`。JS 里不传 `Context`：视图放进哪个页面，就在哪个页面上建出原生的视图。建的时候不带系统主题的样式。

## 参见

- [原生类](../native-classes.md#视图建出来是自由的)：自由和挂上
- [`drawable`](drawable.md)：设要显示的图
