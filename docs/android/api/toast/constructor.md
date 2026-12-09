---
type: reference
native: "android.widget.Toast#Toast()"
---

# `Toast()` 构造函数

**`Toast()`** 构造函数用一个 options 对象创建一条 [`Toast`](../toast.md)。

## 语法

```
new Toast({ text })
new Toast({ text, duration })
```

### 参数

options 的每个成员也是同名的属性，取值、默认值和效果见各自的属性页。值是 `undefined` 的成员当成没写。

**`options.text`**

必填。显示的文字，按 `String()` 转换，`null` 得到空串。见 [`text`](text.md)。

**`options.duration`**

`'short'` 或 `'long'`。不写是 `'short'`。见 [`duration`](duration.md)。

### 返回值

一条新的 `Toast`，还没有交给系统。调 [`show()`](show.md) 才显示。

### 异常

报错的开头都是 `Failed to construct 'Toast': `，下面只写后半句。

**`TypeError`**

- 不传参数：`1 argument required, but only 0 present.`
- 参数不是对象（比如 `5`）：`parameter 1 is not of type 'object'.`
- 没有 `text`（包括参数是 `null`、`{}`）：`required member text is undefined.`
- `duration` 写错：`duration has no value "medium"; expected one of: short / long`。
- 不用 `new`，直接调 `Toast()`：抛 `TypeError`。

## 示例

```js
const hint = new Toast({ text: '已复制' });
console.log(hint.text, hint.duration);
```

**结果**：控制台输出 `已复制 short`。

```js
try {
  // @ts-expect-error 拼错的时长
  new Toast({ text: '已复制', duration: 'medium' });
} catch (err) {
  console.log(String(err));
}
```

**结果**：控制台输出 `TypeError: Failed to construct 'Toast': duration has no value "medium"; expected one of: short / long`。

## 对应的 Android API

`Toast.makeText(Context, CharSequence, int)`，或者 `new Toast(Context)` 再 `setText()`。JS 里不传 context，运行时用 App 的；时长用名字，不用 `LENGTH_SHORT`、`LENGTH_LONG` 这两个整数。

## 参见

- [`Toast`](../toast.md)
- [`show()`](show.md)：交给系统显示
