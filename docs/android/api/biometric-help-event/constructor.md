---
type: reference
---

# `BiometricHelpEvent()` 构造函数

**`BiometricHelpEvent()`** 构造函数创建一个 [`BiometricHelpEvent`](../biometric-help-event.md)。

## 语法

```
new BiometricHelpEvent(type, { helpCode })
new BiometricHelpEvent(type, { helpCode, helpString, cancelable })
```

### 参数

**`type`**

事件名，按 `String()` 转成字符串。运行时派发的是 `'authenticationhelp'`。

**`options.helpCode`**

必须给，对应 [`helpCode`](helpcode.md)。按 `String()` 转成字符串，必须是下面的一个名字：`'acquiredGood'`、`'acquiredPartial'`、`'acquiredInsufficient'`、`'acquiredImagerDirty'`、`'acquiredTooSlow'`、`'acquiredTooFast'`、`'acquiredVendor'`。各个名字的意思见 [`helpCode`](helpcode.md)。

**`options.helpString`**

可选，对应 [`helpString`](helpstring.md)。按 `String()` 转成字符串，`null` 得到空串。不给是 `''`。

**`options.cancelable`**

可选，布尔值，按真假值转换。不给是 `false`。

值是 `undefined` 的成员当作没给。

### 返回值

新建的 `BiometricHelpEvent`。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'BiometricHelpEvent': 1 argument required, but only 0 present.`
- 没传 options，或者 `helpCode` 没给：`Failed to construct 'BiometricHelpEvent': init.helpCode is required`
- `helpCode` 不是那几个名字之一：`BiometricHelpEvent: init.helpCode has no value "wet"; expected one of: acquiredGood / acquiredPartial / acquiredInsufficient / acquiredImagerDirty / acquiredTooSlow / acquiredTooFast / acquiredVendor`
- 不带 `new`，当成函数调用。

## 示例

```js
const event = new BiometricHelpEvent('authenticationhelp', { helpCode: 'acquiredImagerDirty', helpString: '请清洁传感器' });
console.log(event.helpCode, event.helpString, event.cancelable);
const bare = new BiometricHelpEvent('authenticationhelp', { helpCode: 'acquiredPartial' });
console.log(JSON.stringify(bare.helpString));
```

**结果**：控制台输出 `acquiredImagerDirty 请清洁传感器 false`，然后输出 `""`。

```js
try {
  new BiometricHelpEvent('authenticationhelp', /** @type {any} */ ({ helpString: '慢一点' }));
} catch (err) {
  console.log(err instanceof TypeError);
}
```

**结果**：控制台输出 `true`：没给 `helpCode`。

## 对应的 Android API

没有对应的 Java API。系统调 `BiometricPrompt.AuthenticationCallback.onAuthenticationHelp()` 时，运行时把它的两个参数放进事件对象。

## 参见

- [`BiometricHelpEvent`](../biometric-help-event.md)
- [`authenticationhelp`](../biometric-prompt/authenticationhelp-event.md)
- [`dispatchEvent()`](../event-target/dispatchevent.md)：把自己建的事件派发出去
