---
type: reference
native: "android.view.View#setLabelFor"
---

# `View`：`labelFor` 属性

**`labelFor`** 属性表示这段文字是哪个视图的**标签**，通常是输入框前面的那行说明。读屏（TalkBack）停在那个输入框上时，会念出这个标签，用户就知道这个框要填什么。

## 值

一个视图，或者 `null`。写在标签上，值是被说明的那个视图。

- 可读：是。读回的是写进去的那个视图对象。
- 可写：是。视图自由时也能写，被指向的视图也可以是自由的。
- 默认值：`null`。
- 两个视图在同一个页面里才生效。被指向的视图不在这个页面上时不报错，只是读屏找不到它。
- 读屏实际念的内容**未在真机验证**。

### 写错时

不是视图也不是 `null` 时抛 `TypeError`，值不变：

- 字符串（比如一个 id）：`labelFor: expected a View or null, got "field"`。
- 普通对象：`labelFor: expected a View or null, got Object`。

`undefined` 得到 `null`。

## 示例

```js
const label = new TextView();
label.text = '手机号';
const phone = new EditText();
label.labelFor = phone;
console.log(label.labelFor === phone);
```

**结果**：控制台输出 `true`。两个视图放进同一个页面后，读屏停在 `phone` 上时念出「手机号」。念的部分**未在真机验证**。

## 对应的 Android API

`View.setLabelFor(int)` 和 `getLabelFor()`。Java 收的是另一个视图的 id；这里直接收视图，不用给视图分配 id。

## 参见

- [`EditText`](../edit-text.md)：输入框
- [让读屏念对你的界面](../../guides/accessibility.md)
