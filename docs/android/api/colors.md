---
type: concept
---

# 颜色

颜色在 Nacre 的 Android API 里一律写成字符串，写法和 CSS 的十六进制、`rgb()` 一样：

```js
const label = new TextView();
label.textColor = '#3366cc';
label.highlightColor = 'rgba(51, 102, 204, 0.3)';
console.log(label.textColor);
```

**结果**：控制台输出 `#3366cc`。

文字颜色、背景色、边框色、阴影色、渐变的颜色都用这种写法。哪个属性收颜色，写在它自己的成员页上。

## 能写哪些

| 写法 | 例子 | 说明 |
| --- | --- | --- |
| `#rgb` | `'#f00'` | 每个分量一位十六进制 |
| `#rgba` | `'#f008'` | 最后一位是透明度 |
| `#rrggbb` | `'#ff0000'` | 每个分量两位十六进制 |
| `#rrggbbaa` | `'#ff000080'` | 最后两位是透明度，`00` 全透明，`ff` 不透明 |
| `rgb()` / `rgba()` | `'rgb(0, 128, 255)'`、`'rgba(0,0,0,0.5)'` | 分量是 0–255 的数或百分比，透明度是 0–1 的数或百分比 |
| 空格分隔的 `rgb()` | `'rgb(0 0 0 / 50%)'` | 斜线后面是透明度 |
| `transparent` | `'transparent'` | 全透明 |

- 字母不区分大小写，前后的空格不影响：`'#F00'`、`'RGB(1, 2, 3)'`、`'  #abcdef  '` 都可以。
- 超出范围的分量按 CSS 的规则收到范围里：`'rgb(300, -5, 0)'` 画出来是 `rgb(255, 0, 0)`。

> **注意**：8 位十六进制的透明度在**最后**，和 CSS 一样，和 Java 的 `Color.parseColor()` 相反（它的透明度在最前，`#AARRGGBB`）。从 Android 的代码里照抄 `'#80FF0000'`，得到的是另一种颜色。

不支持颜色名（`'red'`）和 `hsl()`。

## 读回的是写进去的字符串

颜色属性读回的就是写进去的那个字符串，空格和大小写都不变：

```js
const label = new TextView();
label.textColor = 'RGB(1, 2, 3)';
console.log(label.textColor);
```

**结果**：控制台输出 `RGB(1, 2, 3)`。

没写过的颜色属性读到的是默认值，默认值写成 `'#rrggbb'` 或 `'#rrggbbaa'`，比如 `TextView` 的 `textColor` 默认是 `'#000000de'`。

## 写错了会怎样

**属性**：不抛异常。控制台输出一条警告，属性保持原来的颜色：

```js
const label = new TextView();
label.textColor = '#123456';
label.textColor = '#GGG';
console.log(label.textColor);
```

**结果**

- 控制台先输出警告：`[Nacre] textColor: "#GGG" is not a valid color, ignored`。警告的开头是属性名。
- 再输出 `#123456`。

`'red'`、`'#12345'`、`'rgb(1, 2)'`、空字符串、`null`、数字也都是写错，处理方式一样。

**构造函数的参数**：抛 `TypeError`。比如 `new ColorDrawable('#GGG')`。

## 深色模式

颜色是固定的值，不随系统的深色模式自动变化。要跟着深色模式换颜色，读页面配置的 [`isNightModeActive`](configuration/isnightmodeactive.md)，在页面的 [`configurationchange`](activity/configurationchange-event.md) 事件里重新设颜色。

## 与 Android 原生写法的对照

| Java | JS |
| --- | --- |
| `tv.setTextColor(Color.parseColor("#3366CC"))` | `tv.textColor = '#3366CC'` |
| `tv.setTextColor(Color.argb(128, 255, 0, 0))` | `tv.textColor = '#ff000080'` 或 `'rgba(255, 0, 0, 0.5)'` |
| `Color.TRANSPARENT` | `'transparent'` |
| `view.setBackgroundColor(Color.RED)` | `view.background = new ColorDrawable('#ff0000')` |

## 参见

- [`ColorDrawable`](color-drawable.md)：用一种颜色填满的背景
- [`GradientDrawable`](gradient-drawable.md)：圆角、边框和渐变
- [设置背景、圆角、边框和阴影](../guides/appearance.md)
