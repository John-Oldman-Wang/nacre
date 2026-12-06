---
type: reference
native: "-[LAContext init]"
---

# `LAContext()` 构造函数

**`LAContext()`** 构造函数创建一个新的认证对象。按钮标题这些设置属于这一个对象，所以每次认证用一个新的。

## 语法

```
new LAContext()
```

### 参数

无。

### 返回值

新建的 `LAContext`。每次调用得到一个不同的对象。它的属性都是默认值：`localizedFallbackTitle` 和 `localizedCancelTitle` 是 `null`，`touchIDAuthenticationAllowableReuseDuration` 是 `0`，`interactionNotAllowed` 是 `false`。

### 异常

无。

## 说明

可以用 `class … extends LAContext` 继承，系统不调用子类覆写的方法，见[继承原生类](../native-classes.md#继承原生类)。

## 示例

```js
const a = new LAContext();
const b = new LAContext();
console.log(a === b, a instanceof NSObject);
```

**结果**：输出 `false true`。

## 对应的 iOS API

`[[LAContext alloc] init]`。

## 参见

- [`evaluatePolicy()`](evaluatepolicy.md)：用这个对象认证
- [一次认证怎么进行](../la-context.md#一次认证怎么进行)
- [安装 `@nacrejs/local-authentication`](../la-context.md#先装上)
