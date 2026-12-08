---
type: reference
native: "android.content.Context#getSystemService"
---

# `Activity`：`autofillManager` 属性

**`autofillManager`** 只读属性是这个页面的 [`AutofillManager`](../autofill-manager.md)：读自动填充开没开，告诉系统一次填写完成了还是放弃了，请自动填充服务给出候选。

## 值

一个 [`AutofillManager`](../autofill-manager.md)。

- 可读：是。同一个页面每次读到的是同一个对象。
- 可写：否。给它赋值抛 `TypeError`。
- 一个页面一个，不同的页面是不同的对象。系统的自动填充按页面进行，`application` 上没有。
- 页面销毁之后读出的还是原来那个对象。它的 [`isEnabled`](../autofill-manager/isenabled.md)、[`hasEnabledAutofillServices`](../autofill-manager/hasenabledautofillservices.md)、[`isAutofillSupported`](../autofill-manager/isautofillsupported.md) 读出销毁那一刻的值；[`commit()`](../autofill-manager/commit.md)、[`cancel()`](../autofill-manager/cancel.md)、[`requestAutofill()`](../autofill-manager/requestautofill.md) 抛 `InvalidStateError`。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const manager = activity.autofillManager;
  console.log(manager === activity.autofillManager, manager instanceof AutofillManager);
});
```

**结果**：控制台输出 `true true`。

## 对应的 Android API

`Context.getSystemService(AutofillManager.class)`，Java 里在页面上调；这里直接挂在页面上。

## 参见

- [`AutofillManager`](../autofill-manager.md)
- [`autofillHints`](../view/autofillhints.md)：告诉服务每个输入框该填什么
