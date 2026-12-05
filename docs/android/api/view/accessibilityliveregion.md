---
type: reference
native: "android.view.View#setAccessibilityLiveRegion"
---

# `View`：`accessibilityLiveRegion` 属性

**`accessibilityLiveRegion`** 属性表示这个视图的内容变了时，读屏（TalkBack）要不要自己念出来，用户不用把读屏挪到这里。适合会自己变的提示：表单的错误信息、倒计时、加载状态。

## 值

下面的字符串之一：

| 取值 | 效果 |
| --- | --- |
| `'none'` | 内容变了不主动念 |
| `'polite'` | 等读屏念完手上正在念的，再念变化 |
| `'assertive'` | 打断正在念的，马上念变化 |

- 可读：是。
- 可写：是。视图自由时也能写，放进页面时交给系统。
- 默认值：`'none'`。
- 大多数提示用 `'polite'`。只有不马上知道就会出问题的（比如付款失败）用 `'assertive'`。
- 读屏实际念的时机和内容**未在真机验证**。

### 写错时

不抛异常。控制台输出一条警告，列出全部可用的名字，值不变：

```
[Nacre] accessibilityLiveRegion has no value "off"; expected one of: none / polite / assertive, ignored
```

## 示例

```js
const error = new TextView();
error.textColor = '#cc0000';
error.accessibilityLiveRegion = 'polite';
const submit = new TextView();
submit.text = '提交';
submit.addEventListener('click', () => {
  error.text = '手机号格式不对';
});
console.log(error.accessibilityLiveRegion);
```

**结果**：控制台输出 `polite`。放进页面后，点「提交」时错误信息出现，读屏念完手上的内容后念「手机号格式不对」。念的部分**未在真机验证**。

## 对应的 Android API

`View.setAccessibilityLiveRegion(int)` 和 `getAccessibilityLiveRegion()`。`View.ACCESSIBILITY_LIVE_REGION_POLITE` 写成 `'polite'`，其余同理。

## 参见

- [`AccessibilityManager`：`interrupt()`](../accessibility-manager/interrupt.md)：打断读屏正在念的
- [让读屏念对你的界面](../../guides/accessibility.md)
