---
type: reference
native: DDMatch
---

# `DDMatch`

**`DDMatch`** 表示系统在一段文字里认出来的一样东西：一个链接、一个电话号码、一个地址、一个日期这些。

它们由 [`UIPasteboard`](ui-pasteboard.md) 的 [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md) 给出。`DDMatch` 本身只有认出来的那段原文 [`matchedString`](dd-match/matchedstring.md)；认出来的是什么，看它是哪个子类，子类上有拆好的各个部分。

**继承关系**：`EventTarget` → `NSObject` → `DDMatch`

## 构造函数

不能用 `new` 创建，子类也一样。`new DDMatch()` 抛 `TypeError: Illegal constructor: DDMatch is created by the runtime, not by new`。实例从 [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md) 的结果里拿。

## 实例属性

还继承 `NSObject` 的属性。

| 属性 | 说明 |
| --- | --- |
| [`matchedString`](dd-match/matchedstring.md) <small>只读</small> | 认出来的那段原文 |

## 子类

| 类 | 是什么 |
| --- | --- |
| [`DDMatchLink`](dd-match-link.md) | 文字里认出来的一个链接 |
| [`DDMatchPhoneNumber`](dd-match-phone-number.md) | 文字里认出来的一个电话号码 |
| [`DDMatchEmailAddress`](dd-match-email-address.md) | 文字里认出来的一个邮箱地址 |
| [`DDMatchPostalAddress`](dd-match-postal-address.md) | 文字里认出来的一个邮政地址 |
| [`DDMatchCalendarEvent`](dd-match-calendar-event.md) | 文字里认出来的一个日期、时间或者一段时间 |
| [`DDMatchShipmentTrackingNumber`](dd-match-shipment-tracking-number.md) | 文字里认出来的一个快递单号 |
| [`DDMatchFlightNumber`](dd-match-flight-number.md) | 文字里认出来的一个航班号 |
| [`DDMatchMoneyAmount`](dd-match-money-amount.md) | 文字里认出来的一个金额 |

## 示例

```js
const scratch = UIPasteboard.pasteboardWithUniqueName();
scratch.string = 'Visit https://example.com/x or mail someone@example.com.';
scratch.detectValuesForPatterns(['link', 'emailAddress']).then((found) => {
  for (const match of [...(found.link ?? []), ...(found.emailAddress ?? [])]) {
    console.log(match.constructor.name, match.matchedString);
  }
  UIPasteboard.removePasteboardWithName(scratch.name);
});
```

**结果**：输出两行：`DDMatchLink https://example.com/x` 和 `DDMatchEmailAddress someone@example.com`。

## 对应的 iOS API

`DDMatch`，在 DataDetection 框架里。子类和 ObjC 同名。

## 参见

- [`detectValuesForPatterns()`](ui-pasteboard/detectvaluesforpatterns.md)：从剪贴板的文字里认出它们
