---
type: reference
native: android.location.LocationListener
---

# `LocationChangeEvent`

**`LocationChangeEvent`** 表示一个定位来源送来了新的位置：哪个来源（[`provider`](location-change-event/provider.md)），送来了哪些位置（[`locations`](location-change-event/locations.md)）。

[`LocationManager`](location-manager.md) 的 [`locationchange`](location-manager/locationchange-event.md) 事件是它。位置用 [`requestLocationUpdates()`](location-manager/requestlocationupdates.md) 要。

**继承关系**：[`Event`](event.md) → `LocationChangeEvent`

## 构造函数

[`LocationChangeEvent()`](location-change-event/constructor.md)

创建一个 `LocationChangeEvent`，`provider` 必须给。运行时派发 `locationchange` 时自己创建它；App 的代码可以用它建一个事件对象，用 [`dispatchEvent()`](event-target/dispatchevent.md) 派发出去，在没有定位时试一试监听器。

## 实例属性

还继承 [`Event`](event.md) 的属性，最常用的是 `type` 和 `target`。下表的属性都是只读的，给它们赋值抛 `TypeError`。

| 属性 | 说明 |
| --- | --- |
| [`provider`](location-change-event/provider.md) <small>只读</small> | 哪个定位来源送来的，比如 `'gps'` |
| [`locations`](location-change-event/locations.md) <small>只读</small> | 送来的位置，[`ALocation`](a-location.md) 的数组，旧的在前 |

这些属性在原型上，不在事件对象自己身上：`Object.keys(event)` 和 `{ ...event }` 拿不到它们，要一个一个读。见[带字段的事件](event.md#带字段的事件)。

## 哪些事件是这个类

| 对象 | 事件 |
| --- | --- |
| [`LocationManager`](location-manager.md) | [`locationchange`](location-manager/locationchange-event.md) |

不能取消。

## 示例

```js
const manager = application.locationManager;
manager.addEventListener('locationchange', (e) => {
  const newest = e.locations[e.locations.length - 1];
  console.log(e instanceof LocationChangeEvent, e.provider, e.locations.length, newest.latitude);
});
manager.requestLocationUpdates(LocationManager.GPS_PROVIDER, { interval: 1000 });
```

**效果**：有了精确位置的权限之后，每送来位置时控制台输出一行：`true`、`gps`、这一次送来了几个位置、最新那个的纬度。

## 对应的 Android API

没有对应的 Java 类。Java 的 `LocationListener.onLocationChanged(Location)` 和 `onLocationChanged(List<Location>)` 在 JS 里是这个事件：`locations` 是送来的位置，只有一个时也是数组；`provider` 是 `requestLocationUpdates()` 时给的来源名。

## 参见

- [`locationchange`](location-manager/locationchange-event.md)：什么时候派发
- [`requestLocationUpdates()`](location-manager/requestlocationupdates.md)
- [`ALocation`](a-location.md)
