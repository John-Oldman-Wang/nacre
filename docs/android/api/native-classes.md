---
type: concept
---

# 原生类

**原生类**表示 Android 系统提供的类：视图（`View`）、文字（`TextView`）、布局容器（`LinearLayout`）、页面（`Activity`）等。它们直接挂在全局上，名字是 Java 的类名，JS 里写 `new TextView()` 就能用。

这一页讲所有原生类共同的规则：名字怎么来的、成员分哪几类、视图怎么放进页面、哪些类不能 `new`、能不能继承。各个类自己的成员见它们的类页。

## 类名和成员名

**类名是 Java 的类名，不带包名。** `android.widget.TextView` 在 JS 里是 `TextView`，`android.graphics.drawable.GradientDrawable` 是 `GradientDrawable`。

**和 JS、Web 已有的名字重名的，前面加 `A`。** `android.graphics.ImageDecoder` 和 Web 的 `ImageDecoder` 同名，在 JS 里叫 [`AImageDecoder`](a-image-decoder.md)。不重名的不加。

**一对 getter、setter 合成一个属性。** Java 的 `getText()` 和 `setText()` 在 JS 里是一个属性 `text`，读就是 get，写就是 set。布尔值的属性保留 Java 的 `is` 前缀：`isEnabled`、`isClickable`。只有 setter 的也是属性。

**参数多的方法收一个 options 对象。** 超过两个参数，或者有可以不传的参数，写成 options 对象，成员名就是参数的意思：

```js
const root = new LinearLayout();
const first = new TextView();
const second = new TextView();
root.addView(second);
root.addView(first, { index: 0 });
console.log(root.children[0] === first);
```

**结果**：控制台输出 `true`。`first` 插在了 `second` 前面。

**没有值用 `null`。** Java 用 -1、0 这类特殊数表示「没有」的地方，JS 里是 `null`。

**整数常量写成字符串。** Java 的 `LinearLayout.VERTICAL` 在 JS 里是 `'vertical'`。见[枚举](enums.md)。

## 四类成员

每个成员都属于下面四类之一。类页和成员页上写明了每个成员是哪一类。

| 类别 | 是什么 | 视图自由时 | 例子 |
| --- | --- | --- | --- |
| 状态 | JS 写、JS 读的值。读回来的永远是写进去的值 | 照常读写 | `text`、`paddingTop`、`orientation` |
| 页面值 | 要靠页面才算得出的结果：排版后的位置和大小、量出的尺寸 | `null` | `frame`、`measure()` |
| 动作 | 让系统马上做一件事 | 抛 `InvalidStateError` | `focus()`、`performClick()` |
| 事件 | 发生了什么，用 `addEventListener()` 监听 | 照常注册，放进页面后开始收到 | `click`、`layoutchange` |

几点说明：

- **状态读回的是写进去的值。** 颜色写 `'#3366CC'` 读回来还是 `'#3366CC'`；长度读回的是写进去的 dp 数，不是换成像素之后的数。
- **系统也会改的状态，视图在页面上时读的是系统现在的值。** 用户会改的输入框文字、手指拖动的滚动位置、动画正在改的位置，都是这一种。视图拿下来时，这一刻的值留在 JS 里。
- **能写成状态的都写成状态。** Java 里「调一个方法设一下」的，在 JS 里是可写的属性；只有让系统马上做一件事的才是方法。

## 视图建出来是自由的

`new TextView()` 不收参数，建出来的视图是**自由**的：还没有原生的视图，也不属于任何页面。

```js
const label = new TextView();
label.text = '还没放进页面';
console.log(label.activity, label.text);
```

**结果**：控制台输出 `null 还没放进页面`。自由的视图也能读写状态。

视图放进页面的树之后才**挂上**：写 [`activity.contentView`](activity/contentview.md)，或者加进一个已经挂上的父视图。挂上的那一刻，运行时在这个页面上建出原生的视图，把 JS 里写过的状态全部设过去，再装上监听器。从树上拿下来，视图变回自由的，状态和监听器都留在 JS 里，下次挂上时再设回去。

| | 自由 | 挂上 |
| --- | --- | --- |
| `view.activity` | `null` | 它所在的页面 |
| 状态 | 读写 JS 里的值 | 读写 JS 里的值，写的同时设给系统 |
| 页面值 | `null` | 系统算出的值 |
| 动作 | 抛 `InvalidStateError` | 执行 |
| 事件 | 只记下监听器 | 收到事件 |

所以建界面的代码可以先在自由的视图上把树搭好、属性设好，最后一次写进 `contentView`。

### 树记在 JS 里

视图的父子关系由 JS 这一侧记着，自由的视图之间也能搭树：

- [`parent`](view/parent.md)：父视图，没有时是 `null`。
- [`children`](view-group/children.md)：`ViewGroup` 的子视图数组。数组是冻结的，树没变时每次读到同一个数组。
- [`addView()`](view-group/addview.md)、[`removeView()`](view-group/removeview.md)、[`removeAllViews()`](view-group/removeallviews.md)：改树。

加一个已经有父视图的视图，是把它移过来。树不对时抛 `DOMException`：

```js
const outer = new LinearLayout();
const inner = new LinearLayout();
outer.addView(inner);
try {
  inner.addView(outer);
} catch (err) {
  console.log(err instanceof DOMException, err.name);
}
```

**结果**：控制台输出 `true HierarchyRequestError`。把祖先加成子视图会成环，被拒绝，树不变。

能放任意多个子视图的只有 [`ViewGroup`](view-group.md) 的子类。[`ScrollView`](scroll-view.md) 只放一份内容，它没有 `addView()`，内容写在它的 `contentView` 上。

## 默认值是 Android 的默认值

视图建出来不带系统主题的样式。每个属性的默认值是 Android 的视图不带主题时的值，自由时也读得到，写在各个成员页的「值」一节里。比如 `TextView` 的默认字号、字色、内边距，以及布局容器裁不裁子视图，都照 Android 的默认值，和 CSS 的默认值不同。

## 不能 `new` 的类

有些对象只能由系统创建，JS 从别的对象上拿到它们：

| 类 | 从哪里拿 |
| --- | --- |
| [`Application`](application.md) | 全局的 `application`，只有这一个 |
| [`Activity`](activity.md) | `activitycreate` 事件的 `e.activity`，或者 `application.activities` |
| [`Configuration`](configuration.md)、[`WindowInsets`](window-insets.md) 等快照 | 每次读对应的属性得到一份 |

`new` 这些类抛 `TypeError`：

```js
try {
  // @ts-expect-error 页面只能由系统创建
  new Activity();
} catch (err) {
  console.log(String(err));
}
```

**结果**：控制台输出 `TypeError: Illegal constructor: Activity is created by the system, not by new`。

[`ViewGroup`](view-group.md) 是抽象类，`new ViewGroup()` 抛 `TypeError: Illegal constructor: ViewGroup is abstract and cannot be constructed; extend a concrete class such as LinearLayout`。要一个容器，用它的子类 `LinearLayout`、`FrameLayout`、`ConstraintLayout`。

## 继承

JS 的类可以继承原生类，用来把一组配置好的视图包成一个类：

```js
class Badge extends TextView {
  constructor() {
    super();
    this.textSize = 12;
    this.paddingStart = 8;
    this.paddingEnd = 8;
  }
  /** @param {number} count */
  show(count) {
    this.text = count > 99 ? '99+' : String(count);
  }
}

const badge = new Badge();
badge.show(120);
console.log(badge.text, badge instanceof TextView);
```

**结果**：控制台输出 `99+ true`。

继承只在 JS 这一层：

- **系统那边建的是原型链上最近的原生类。** `Badge` 放进页面时，系统里是一个普通的 `TextView`。从 `parent`、`children` 读回来的还是同一个 `Badge` 对象，子类的方法和字段都在。
- **子类覆写的方法系统不会来调。** 系统要告诉 JS 的事只通过事件。在子类里写一个 `onDraw()`，系统不会调用它。
- **运行时派发事件也不经过子类覆写的方法。** 子类覆写了 `dispatchEvent()`、`addEventListener()` 或 `removeEventListener()`，系统的事件照样送到监听器；只有 JS 里写的调用走覆写的那个。和浏览器里自定义元素覆写 `dispatchEvent()` 一样。
- **抽象类和系统创建的类继承了也不能 `new`。** 直接继承 `ViewGroup`、`Activity` 的类，`new` 时抛 `TypeError`。

不用继承也能做到同样的事：写一个函数，创建并配置好视图再返回。两种写法效果一样，按代码组织的习惯选。

## 可以挂自己的数据

原生类的实例是普通的 JS 对象，可以往上面挂自己的属性：

```js
const row = new TextView();
/** @type {any} */ (row).itemId = 42;
```

**效果**：`row` 上多了一个 `itemId`，界面不变。只要视图还在界面上，或者 JS 还引用着它，这个属性就一直在。

这也是属性名拼错不报错的原因：`label.txet = 'Hi'` 只是多挂了一个属性。装上 `@nacrejs/types` 之后，类型检查会在这一行报错。用 TypeScript 写挂自己数据的代码时，推荐用 `WeakMap` 以视图为键存数据，或者用继承把字段声明在子类上，这样类型检查能看懂。

## 对象什么时候被回收

- 没有任何引用的对象会被自动回收，不需要手动释放。
- 放进界面的视图由它的父视图或页面持有，不需要另外保存引用。
- 同一个原生对象永远对应同一个 JS 对象，可以用 `===` 比较。

## 与 Android 原生写法的对照

| Java | JS |
| --- | --- |
| `new TextView(context)` | `new TextView()` |
| `tv.setText("Hi")` / `tv.getText()` | `tv.text = 'Hi'` / `tv.text` |
| `v.setEnabled(false)` / `v.isEnabled()` | `v.isEnabled = false` / `v.isEnabled` |
| `layout.setOrientation(LinearLayout.VERTICAL)` | `layout.orientation = 'vertical'` |
| `parent.addView(child, 0)` | `parent.addView(child, { index: 0 })` |
| `parent.getChildAt(0)` / `getChildCount()` | `parent.children[0]` / `parent.children.length` |
| `activity.setContentView(root)` | `activity.contentView = root` |
| `new ImageDecoder…`（`android.graphics.ImageDecoder`） | `AImageDecoder` |

## 参见

- [运行时怎么工作](how-it-works.md)：页面的生命、事件、报错、参数转换
- [枚举](enums.md)：整数常量写成字符串
- [单位](units.md)：长度为什么是 dp
- [`View`](view.md)：所有视图的基类
- [在屏幕上摆放视图](../guides/views.md)
