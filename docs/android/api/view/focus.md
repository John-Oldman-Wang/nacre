---
type: reference
native: "android.view.View#requestFocus"
---

# `View`：`focus()` 方法

**`focus()`** 方法让视图拿到焦点。[输入框](../edit-text.md)拿到焦点时，屏幕底部弹出键盘。

## 语法

```
focus()
```

### 参数

无。

### 返回值

布尔值：拿到了焦点是 `true`，拿不到是 `false`。

最常见的拿不到的情况：视图的 [`focusable`](focusable.md) 不是 `'focusableInTouchMode'`，而窗口处在触屏模式（用户用手指操作屏幕）。大多数视图的 `focusable` 默认是 `'auto'`，所以 `new TextView()` 放进页面后调 `focus()` 返回 `false`；`EditText` 默认能拿到。

### 异常

**`DOMException`**

视图自由时调用，抛 `InvalidStateError`：`Failed to execute 'focus': the view is not attached to an activity`。

## 说明

- 拿到焦点之后马上读 [`isFocused`](isfocused.md)，是 `true`。
- [`focus`](focus-event.md) 事件不在调用的当场派发：`focus()` 返回、当前的代码执行完之后，才执行监听器。
- 视图是 `EditText`、它的 [`showSoftInputOnFocus`](../edit-text/showsoftinputonfocus.md) 是 `true`（默认）时，键盘弹出来。是 `false` 时拿到焦点，键盘不弹。
- 键盘弹出时会盖住页面下面的部分。怎么让内容让开，见[跟着键盘移动界面](../../guides/keyboard.md)。

## 示例

### 点一个按钮，开始输入

```js
application.addEventListener('activitycreate', (e) => {
  const root = new LinearLayout();
  root.orientation = 'vertical';
  const edit = new TextView();
  edit.text = '修改昵称';
  const field = new EditText();
  field.isMultiline = false;

  edit.addEventListener('click', () => {
    console.log(field.focus());
  });

  root.addView(edit);
  root.addView(field);
  e.activity.contentView = root;
});
```

**效果**：用户点「修改昵称」，输入框拿到焦点，键盘从屏幕底部弹出来，控制台输出 `true`。

### 视图自由时不能调

```js
const field = new EditText();
try {
  field.focus();
} catch (err) {
  console.log(err instanceof DOMException, err.name);
}
```

**结果**：控制台输出 `true InvalidStateError`。

## 对应的 Android API

`View.requestFocus()`。Java 里用代码调 `requestFocus()`，键盘不会弹出来；这里的 `focus()` 在输入框的 `showSoftInputOnFocus` 是 `true` 时弹出键盘，不需要另外调 `InputMethodManager.showSoftInput()`。

## 参见

- [`blur()`](blur.md)：放掉焦点，收起键盘
- [`focusable`](focusable.md)：能不能拿到焦点
- [做一个输入框](../../guides/text-input.md#用代码拿焦点和收起键盘)
