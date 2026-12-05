---
type: reference
---

# `Session`：`isPersistent()` 方法

**`isPersistent()`** 方法说明这个分区的数据在 App 重启之后还在不在。

## 语法

```
isPersistent()
```

### 参数

无。

### 返回值

布尔值，总是 `true`：分区都存在手机上，不只在内存里。

### 异常

无。

## 示例

```js
console.log(session.defaultSession.isPersistent(), session.fromPartition('persist:shop').isPersistent());
```

**结果**：控制台输出 `true true`。

## 对应的 Android API

没有对应的 Android API：系统的分区都存在手机上。写法照 Electron 的 `ses.isPersistent()`。

## 参见

- [`Session`](../session.md)
- [`session.fromPartition()`](frompartition.md)
