---
type: reference
---

# `LocationChangeEvent()` 构造函数

**`LocationChangeEvent()`** 构造函数创建一个 [`LocationChangeEvent`](../location-change-event.md)。

## 语法

```
new LocationChangeEvent(type, { provider })
new LocationChangeEvent(type, { provider, locations, cancelable })
```

### 参数

**`type`**

事件名，按 `String()` 转成字符串。运行时派发的是 `'locationchange'`。

**`options.provider`**

必须给，对应 [`provider`](provider.md)。按 `String()` 转成字符串，`null` 得到空串。

**`options.locations`**

可选，对应 [`locations`](locations.md)。一个数组，或者别的可迭代对象，每一项都要是 [`ALocation`](../a-location.md)。不给是空数组。

**`options.cancelable`**

可选，布尔值，按真假值转换。不给是 `false`。

值是 `undefined` 的成员当作没给。

### 返回值

新建的 `LocationChangeEvent`。`locations` 是一个新的冻结数组，按给的顺序。

### 异常

**`TypeError`**

- 没传事件名：`Failed to construct 'LocationChangeEvent': 1 argument required, but only 0 present.`
- 没传 options，或者 `provider` 没给：`Failed to construct 'LocationChangeEvent': init.provider is required`
- `locations` 不是数组或可迭代对象，或者其中一项不是 `ALocation`：比如 `LocationChangeEvent: init.locations must be an array of ALocation, got Object`
- 不带 `new`，当成函数调用。

## 示例

### 不定位也能试监听器

```js
const manager = application.locationManager;
manager.addEventListener('locationchange', (e) => {
  console.log('收到', e.provider, e.locations[0].latitude, e.locations[0].longitude);
});
const fake = new ALocation({ provider: 'gps', latitude: 31.2304, longitude: 121.4737 });
manager.dispatchEvent(new LocationChangeEvent('locationchange', { provider: 'gps', locations: [fake] }));
```

**结果**：控制台输出 `收到 gps 31.2304 121.4737`。自己派发的事件当场执行监听器，不要定位权限，系统的定位也不受影响。

### 写错时

```js
try {
  new LocationChangeEvent('locationchange', /** @type {any} */ ({ locations: [] }));
} catch (err) {
  console.log(err instanceof TypeError);
}
```

**结果**：控制台输出 `true`：没给 `provider`。

## 对应的 Android API

没有对应的系统 API。运行时在 `LocationListener.onLocationChanged()` 里建这个事件对象。

## 参见

- [`LocationChangeEvent`](../location-change-event.md)
- [`locationchange`](../location-manager/locationchange-event.md)
- [`dispatchEvent()`](../event-target/dispatchevent.md)：把自己建的事件派发出去
