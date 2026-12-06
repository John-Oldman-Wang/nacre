---
type: reference
native: "android.view.View#animate"
---

# `View`：`animate()` 方法

**`animate()`** 方法让视图的几个属性在一段时间里从现在的值连续变到给定的值，返回一个 `Promise`：跑完兑现 `true`，被打断兑现 `false`。

## 语法

```
animate(to)
animate(to, { duration, delay, interpolator, signal })
```

### 参数

**`to`**

一个对象，写要动的属性和它们的终点。只写要动的，没写的属性不动。能写的属性：

| 键 | 是什么 | 单位 |
| --- | --- | --- |
| `alpha` | [不透明度](alpha.md)，0 到 1 | 比例 |
| `translationX`、`translationY` | [向右](translationx.md)、[向下](translationy.md)平移 | dp |
| `translationZ` | 在 `elevation` 上[再抬高](translationz.md) | dp |
| `scaleX`、`scaleY` | [横向](scalex.md)、[纵向](scaley.md)缩放 | 倍数 |
| `rotation` | 在屏幕平面里[顺时针旋转](rotation.md) | 度 |
| `rotationX`、`rotationY` | 绕[横轴](rotationx.md)、[竖轴](rotationy.md)旋转 | 度 |

每个值按 `Number()` 转换。表里没有的键不管，也不报错。一个能动的键都没有时，`Promise` 马上兑现 `true`。

**`options.duration`**

动画用多久，毫秒，不小于 0。不写是 `300`。写 0 时一开始就到终点。

**`options.delay`**

开始之前等多久，毫秒，不小于 0。不写是 `0`。等待期间属性不变。

**`options.interpolator`**

速度曲线，一个[插值器](../base-interpolator.md)或 `null`。不写或写 `null` 是 Android 默认的曲线：先加速后减速。要匀速，写 `new LinearInterpolator()`。

**`options.signal`**

一个 [`AbortSignal`](../../../api/abort-signal.md)。中止它，动画停在当时的位置，`Promise` 兑现 `false`。调用时它已经中止了，动画不开始，`Promise` 马上兑现 `false`。

### 返回值

一个 `Promise<boolean>`：

- 兑现 `true`：动画跑完了，`to` 里的属性都到了终点。
- 兑现 `false`：动画被打断了，属性停在被打断那一刻的值。打断的情况见下面的[说明](#说明)。

### 异常

不直接抛异常，出错时返回一个被拒绝的 `Promise`，属性都不变。参数先检查，再检查视图在不在页面上。

**`DOMException`**（`InvalidStateError`）

- 视图是自由的，不在任何页面上：`Failed to execute 'animate': the view is not attached to an activity`。

**`TypeError`**

- 不传参数：`Failed to execute 'animate': 1 argument required, but only 0 present.`
- `to` 不是对象：`Failed to execute 'animate' on 'View': parameter 1 is not of type 'object'.`
- `to` 里的值不是有限的数：比如 `Failed to execute 'animate' on 'View': alpha: expected a finite number, got "x"`。
- options 不是对象：`Failed to execute 'animate' on 'View': parameter 2 is not of type 'object'.`
- `interpolator` 不是插值器：`Failed to execute 'animate' on 'View': interpolator: expected a BaseInterpolator, got Object`。
- `signal` 不是 `AbortSignal`：`Failed to execute 'animate' on 'View': signal: expected an AbortSignal, got Object`。

**`RangeError`**

- `alpha` 不在 0 到 1 之间：`Failed to execute 'animate' on 'View': alpha: expected a number between 0 and 1, got 2`。
- `duration` 或 `delay` 是负数：比如 `Failed to execute 'animate' on 'View': duration: expected a number not less than 0, got -1`。

## 说明

**起点**是动画真正开始（等完 `delay`）时属性的值。

**动画中途读属性**，读到的是屏幕上此刻的中间值，比如 `view.translationY` 读到 0 到终点之间的数。

**跑完时**，如果速度曲线在终点 `1` 处的取值是 `1`（默认曲线和大多数插值器），属性在 JS 里读到的正好是 `to` 里写的数：写 `alpha: 0.3`，跑完读回 `0.3`，没有浮点误差。如果速度曲线在终点 `1` 处不是 `1`（比如 [`CycleInterpolator`](../cycle-interpolator.md)），属性停在曲线结束时的位置，不会跳回 `to`。

**被打断**有三种情况，`Promise` 都兑现 `false`，属性停在被打断那一刻的值：

- **同一个属性上又调了 `animate()`。** 后调的接走这个属性。先调的那次，所有属性都被接走了才算被打断；只被接走一部分时，它接着把剩下的属性跑完，照样兑现 `true`。
- **`signal` 中止了。**
- **视图离开了页面**：从树上拿下来、所在页面的 [`contentView`](../activity/contentview.md) 换掉了、页面被销毁。属性在 JS 里留着离开那一刻的值，再放回页面也还是这个值。

**系统关掉了动画**：[`application.animatorDurationScale`](../application/animatordurationscale.md) 是 0 时，动画一开始就结束，属性到终点，`Promise` 兑现 `true`。缩放不是 1 时，实际的时长是 `duration` 乘以缩放。

`animate()` 只做一次。要反复播放、无限重复、暂停、跳到某一刻，用 [`ObjectAnimator`](../object-animator.md)；要动别的东西（文字、颜色），用 [`ValueAnimator`](../value-animator.md)。

## 示例

### 淡入并上移

```js
application.addEventListener('activitycreate', async (e) => {
  const root = new LinearLayout();
  root.orientation = 'vertical';
  root.paddingTop = 120;
  const title = new TextView();
  title.text = '欢迎回来';
  title.textSize = 28;
  title.alpha = 0;
  title.translationY = 24;
  root.addView(title);
  e.activity.contentView = root;

  const finished = await title.animate({ alpha: 1, translationY: 0 }, { duration: 400 });
  console.log(finished, title.alpha, title.translationY);
});
```

**效果**

- 页面出现后，「欢迎回来」从下方 24 dp 处淡入并上移到位置上，用 0.4 秒。
- 跑完后控制台输出 `true 1 0`。

### 被后来的动画接走

```js
application.addEventListener('activitycreate', async (e) => {
  const box = new TextView();
  box.text = '方块';
  e.activity.contentView = box;

  const first = box.animate({ translationX: 200 }, { duration: 1000 });
  await new Promise((resolve) => setTimeout(resolve, 100));
  const second = box.animate({ translationX: 0 }, { duration: 100 });
  console.log(await first, await second, box.translationX);
});
```

**结果**：控制台输出 `false true 0`。第一次动画跑了 0.1 秒，`translationX` 被第二次接走，第一次兑现 `false`；第二次把 `box` 送回 0，兑现 `true`。

### 用 `signal` 中途停下

```js
application.addEventListener('activitycreate', async (e) => {
  const icon = new TextView();
  icon.text = '↻';
  icon.textSize = 40;
  e.activity.contentView = icon;

  const controller = new AbortController();
  setTimeout(() => { controller.abort(); }, 200);
  const finished = await icon.animate({ rotation: 90 }, { duration: 1000, signal: controller.signal });
  console.log(finished, icon.rotation);
});
```

**结果**：控制台输出 `false` 和 0 到 90 之间的一个角度。图标停在那个角度。

## 对应的 Android API

`View.animate()` 返回的 `ViewPropertyAnimator`：

| Java | JS |
| --- | --- |
| `v.animate().alpha(1f).translationY(0f)` | `v.animate({ alpha: 1, translationY: 0 })`，长度是 dp |
| `.setDuration(400)` | `{ duration: 400 }` |
| `.setStartDelay(100)` | `{ delay: 100 }` |
| `.setInterpolator(new LinearInterpolator())` | `{ interpolator: new LinearInterpolator() }` |
| `.withEndAction(() -> …)` | `await v.animate(…)` 之后的代码，或者 `.then()` |
| `v.animate().cancel()` | 中止 `signal` |

JS 里每调一次是独立的一次动画，有自己的结果。`interpolator` 是 `null` 时是先加速后减速，不是匀速。

## 参见

- [`ObjectAnimator`](../object-animator.md)：能反复播放的视图动画
- [`BaseInterpolator`](../base-interpolator.md)：速度曲线
- [`AbortController`](../../../api/abort-controller.md)：中止
- [让视图动起来](../../guides/animation.md)
