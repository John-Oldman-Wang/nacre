---
type: reference
---

# `Application`：`nativeModules` 属性

**`nativeModules`** 只读属性给出登记进这个 App 的原生模块。原生模块是用 Kotlin 写的一段代码，按名字登记进 App，提供一组方法和事件，跟着 npm 包或者 App 自己的原生代码进来。

## 值

`NativeModules`。怎么用见[原生模块](../../../api/native-modules.md)。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 每次读到的是同一个对象。一个模块都没有时，它的 `names` 是空数组。
- 原生模块在 JS 第一次读 `application.nativeModules` 时才创建，不在 App 启动时创建。要等某件事之后（比如用户同意了隐私协议）再创建模块，就等那之后再读它。

## 示例

下面用示例模块 `@nacrejs/example-module`（登记的名字是 `example`）。

```js
const modules = application.nativeModules;
if (modules.has('example')) {
  const example = modules.get('example');
  console.log(example.call('add', 1, 2));
} else {
  console.log('没有装示例模块');
}
```

**结果**：装了 `@nacrejs/example-module` 的项目输出 `3`，没装的输出 `没有装示例模块`。

## 对应的 Android API

没有对应的系统 API。Kotlin 一侧怎么写原生模块，见指南[写自己的原生模块](../../guides/native-modules.md)。

## 参见

- [原生模块](../../../api/native-modules.md)：`NativeModules`、`NativeModule` 的用法
- [写自己的原生模块](../../guides/native-modules.md)
- [从 JS 调原生模块](../../../guides/call-native-modules.md)
