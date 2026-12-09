---
type: reference
native: "android.location.Location#isMock"
---

# `ALocation`：`isMock` 属性

**`isMock`** 只读属性表示这个位置是不是模拟的：来自测试用的定位来源，或者来自手机上一个模拟位置的 App，而不是真的定位。

## 值

布尔值。

- 可读：是。
- 可写：否。给它赋值抛 `TypeError`。
- 位置建好之后不变。
- `true`：模拟的位置。在 Pixel 6（Android 17）上验过：从测试用的定位来源送来的位置，`isMock` 是 `true`。
- `false`：真的定位。
- 用 [`new ALocation()`](constructor.md) 建的：是 `init.isMock` 按 `Boolean()` 转换的结果，没给是 `false`。

## 示例

```js
application.locationManager.getCurrentLocation(LocationManager.GPS_PROVIDER).then((location) => {
  if (location === null) return;
  if (location.isMock) {
    console.log('这是模拟的位置，不能用来打卡');
    return;
  }
  console.log('打卡成功');
});
```

**效果**：有了精确位置的权限之后，定到的位置是模拟的时输出 `这是模拟的位置，不能用来打卡`，否则输出 `打卡成功`。

## 对应的 Android API

`Location.isMock()`；Android 11 上是 `Location.isFromMockProvider()`。

## 参见

- [`provider`](provider.md)：哪个定位来源给的
