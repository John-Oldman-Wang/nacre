---
type: reference
native: "android.widget.Toast#setText"
---

# `Toast`：`text` 属性

**`text`** 属性是提示显示的文字。

## 值

字符串。

- 可读：是。读回的是写进去的值（转换之后的）。
- 可写：是。随时能写。
- 默认值：没有，构造时必须给。
- 写入时按 `String()` 转换：`5` 得到 `'5'`；`null` 和 `undefined` 得到空串 `''`。所以写入不会出错。
- 调 [`show()`](show.md) 时交给系统。提示正在显示时改它，正在显示的那条不变；下一次 `show()` 才用新的文字。

## 示例

```js
const status = new Toast({ text: '正在上传' });
// @ts-expect-error 类型上 text 是字符串，运行时照样转换
status.text = 3;
console.log(status.text, typeof status.text);
```

**结果**：控制台输出 `3 string`。

```js
const step = new Toast({ text: '第一步' });
step.addEventListener('close', () => {
  step.text = '第二步';
  step.show();
}, { once: true });
step.show();
```

**效果**：屏幕上先显示「第一步」，收起之后显示「第二步」。

## 对应的 Android API

`Toast.setText(CharSequence)`。Java 的文字提示没有读文字的方法；JS 里 `text` 读得出来。

## 参见

- [`duration`](duration.md)：显示多久
- [`show()`](show.md)：交给系统显示
