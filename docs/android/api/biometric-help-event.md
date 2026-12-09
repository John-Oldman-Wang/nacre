---
type: reference
---

# `BiometricHelpEvent`

**`BiometricHelpEvent`** 表示验证对话框弹着、传感器读的时候系统给的一条提示：出了什么情况，系统要对用户说什么。

[`BiometricPrompt`](biometric-prompt.md) 的 [`authenticationhelp`](biometric-prompt/authenticationhelp-event.md) 事件是它。

**继承关系**：[`Event`](event.md) → `BiometricHelpEvent`

## 构造函数

[`BiometricHelpEvent()`](biometric-help-event/constructor.md)

创建一个 `BiometricHelpEvent`，`helpCode` 必须给。运行时派发 `authenticationhelp` 时自己创建它；App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](event-target/dispatchevent.md) 派发出去，试一试监听器。

## 实例属性

还继承 [`Event`](event.md) 的属性，最常用的是 `type` 和 `target`。下表的属性都是只读的，给它们赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`helpCode`](biometric-help-event/helpcode.md) <small>只读</small> | 出了什么情况，比如手指只按到了一部分 |
| [`helpString`](biometric-help-event/helpstring.md) <small>只读</small> | 系统给用户的一句话，跟着手机的语言 |

这些属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它们，要一个一个读。见[带字段的事件](event.md#带字段的事件)。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`BiometricPrompt`](biometric-prompt.md) | [`authenticationhelp`](biometric-prompt/authenticationhelp-event.md) |

不能取消。

## 示例

```js
const prompt = new BiometricPrompt({ title: '解锁', negativeButtonText: '取消' });
prompt.addEventListener('authenticationhelp', (e) => {
  console.log(e instanceof BiometricHelpEvent, e.helpCode, e.helpString);
});
prompt.dispatchEvent(new BiometricHelpEvent('authenticationhelp', { helpCode: 'acquiredTooFast', helpString: '手指移得太快' }));
```

**结果**：控制台输出 `true acquiredTooFast 手指移得太快`。自己派发的事件当场执行监听器，不弹对话框。

## 对应的 Android API

没有对应的 Java 类。`helpCode`、`helpString` 来自 `BiometricPrompt.AuthenticationCallback.onAuthenticationHelp(int helpCode, CharSequence helpString)` 的两个参数。

## 参见

- [`authenticationhelp`](biometric-prompt/authenticationhelp-event.md)：什么时候派发
- [`BiometricPrompt`](biometric-prompt.md)
