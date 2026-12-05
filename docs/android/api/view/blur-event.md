---
type: reference
native: "android.view.View.OnFocusChangeListener#onFocusChange"
---

# `View`：`blur` 事件

**`blur`** 事件在视图失去焦点之后派发。

## 语法

```
view.addEventListener('blur', (event) => { })
```

## 事件对象

[`Event`](../../../api/event.md)。`type` 是 `'blur'`，`target` 是失去焦点的视图。不能取消，不带别的字段。

## 什么时候派发

- 代码调 [`blur()`](blur.md) 放掉了这个视图的焦点之后。
- 焦点移到了别的视图之后，比如在输入框里按了键盘上的「下一项」。
- 不在失去焦点的当场派发：当前正在执行的代码结束之后，才执行监听器。监听器执行时 [`isFocused`](isfocused.md) 已经是 `false`。
- 只派发给失去焦点的那个视图，不派发给它的父视图。
- 视图自由时就能加监听器，放进页面后开始收到。

## 示例

### 离开输入框时检查内容

```js
const email = new EditText();
email.inputType = 'email';
email.isMultiline = false;
const hint = new TextView();
email.addEventListener('blur', () => {
  hint.text = email.text.includes('@') ? '' : '邮箱地址里要有 @';
});
```

**效果**：两个视图放进页面后，用户填完邮箱、焦点离开输入框时，内容里没有 `@` 就在 `hint` 里显示提示。

## 对应的 Android API

`View.setOnFocusChangeListener()` 装的 `OnFocusChangeListener` 的 `onFocusChange(v, hasFocus)`：`hasFocus` 是 `false` 时这里派发 `blur`。

## 参见

- [`focus`](focus-event.md)：拿到焦点
- [`blur()`](blur.md)：用代码放掉焦点
