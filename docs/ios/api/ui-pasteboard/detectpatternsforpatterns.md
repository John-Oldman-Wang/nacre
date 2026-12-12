---
type: reference
native: "-[UIPasteboard detectPatternsForPatterns:completionHandler:]"
---

# `UIPasteboard`：`detectPatternsForPatterns()` 方法

**`detectPatternsForPatterns()`** 方法判断剪贴板里的文字像不像网址、数字、电话号码这些。它只说像哪几种，不取出内容，不会弹出系统提示。

## 语法

```
detectPatternsForPatterns(patterns)
detectPatternsForPatterns(patterns, { inItemSet })
```

### 参数

**`patterns`**

要判断的模式名的数组。可以写的模式：

| 模式 | 认什么 |
| --- | --- |
| `'probableWebURL'` | 看起来是一个网址，比如 `https://www.apple.com/` |
| `'probableWebSearch'` | 看起来是要拿去搜索的词 |
| `'number'` | 一个数，比如 `42` |
| `'link'` | 文字里有链接 |
| `'phoneNumber'` | 文字里有电话号码 |
| `'emailAddress'` | 文字里有邮箱地址 |
| `'postalAddress'` | 文字里有邮政地址 |
| `'calendarEvent'` | 文字里有日期和时间 |
| `'shipmentTrackingNumber'` | 文字里有快递单号 |
| `'flightNumber'` | 文字里有航班号 |
| `'moneyAmount'` | 文字里有金额 |

空数组 `[]` 也可以，结果是空数组。

**`options.inItemSet`**

条目下标的数组，或者 `null`，可选。

- 不传：只看第一条，结果是一个数组。
- 传数组，比如 `[0, 1]`：看这几条，结果是每条一个数组。
- 传 `null`：看全部条目，结果是每条一个数组。

### 返回值

`Promise`。

- 不传 `inItemSet`：兑现成模式名的数组，是 `patterns` 里认出来的那几个，按名字排序。一个都不像时是空数组。
- 传了 `inItemSet`：兑现成数组的数组，每条一个，顺序和下标一样。
- 系统判断失败时拒绝成 `NSError`（例如在 App 自建的剪贴板而不是 [`generalPasteboard`](generalpasteboard.md) 上调用时，会失败并报 `"The pasteboard name … is not valid."`）。

### 异常

下面这些在调用的那一行就抛，不变成拒绝的 Promise：

**`TypeError`**

- `patterns` 不是数组：`detectPatternsForPatterns: patterns must be an array of pattern names, got "number"`。
- 有不认识的模式名：`pattern has no value "url"; expected one of: probableWebURL / probableWebSearch / number / link / phoneNumber / emailAddress / postalAddress / calendarEvent / shipmentTrackingNumber / flightNumber / moneyAmount`。
- `inItemSet` 写错，报错和 [`valuesForPasteboardType()`](valuesforpasteboardtype.md#异常) 一样。

**`RangeError`**

- 有一个下标超出范围：`item index 5 is out of range: the pasteboard has 2 items`。

## 说明

- 它不取内容，所以不会弹出[系统提示](../ui-pasteboard.md#读取时的系统提示)。可以在 App 回到前台时调用它，决定要不要显示「打开剪贴板里的链接」这类按钮，等用户点了再读内容。
- 模式识别只支持 [`generalPasteboard`](generalpasteboard.md)；在 App 自己建的命名剪贴板上调用会拒绝成 `NSError`。
- 要拿到认出来的值（是哪个网址、哪个电话号码），用 [`detectValuesForPatterns()`](detectvaluesforpatterns.md)，它会取内容。

## 示例

```js
const pasteboard = UIPasteboard.generalPasteboard;
pasteboard.detectPatternsForPatterns(['probableWebURL', 'number']).then((found) => {
  console.log(found);
});
```

**结果**：当剪贴板文字像网址时输出 `["probableWebURL"]`（过程不读取剪贴板内容）。

## 对应的 iOS API

`-[UIPasteboard detectPatternsForPatterns:completionHandler:]` 和 `-[UIPasteboard detectPatternsForPatterns:inItemSet:completionHandler:]`，是不是带 `inItemSet` 选哪一个。`UIPasteboardDetectionPattern` 常量去掉前缀、首字母小写，`NSSet` 写成数组。回调换成了 Promise。

## 参见

- [`detectValuesForPatterns()`](detectvaluesforpatterns.md)：取出认出来的值
- [不弹提示，先看剪贴板里是不是网址](../../guides/clipboard.md#打开剪贴板里的链接)
