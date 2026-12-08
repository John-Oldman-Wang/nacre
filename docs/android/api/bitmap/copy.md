---
type: reference
native: "android.graphics.Bitmap#copy"
---

# `Bitmap`：`copy()` 方法

**`copy()`** 方法把这张图复制成一张新的 [`Bitmap`](../bitmap.md)。复制时可以换像素格式，也可以让新的图能改。

## 语法

```
copy()
copy(options)
```

### 参数

**`options`** <small>可选</small>

复制时的设置。不传、传 `null`，或者某个成员是 `undefined`，都等于没写这一项。

**`options.config`**

新图的像素格式，[`config`](config.md) 的取值之一。不写时和这张图一样；这张图的 `config` 是 `null` 时是 `'argb8888'`。`'rgba1010102'` 要 Android 13 起才能写。

- 显存里的图（`'hardware'`）读写不了像素，复制成 `'argb8888'` 就能读写。
- 写 `'hardware'` 时，新图放在显存里，不能改。

**`options.isMutable`**

布尔值，新图能不能改，见 [`isMutable`](ismutable.md)。不写是 `false`。按真假值转换：`1` 得到 `true`。

### 返回值

一张新的 `Bitmap`，宽高和这张图一样，像素按新的格式存。新图和原来的图互不影响：改新图，原来的图不变。

方法是同步的：直接返回新图，不是 `Promise`。

### 异常

报错的开头都是 `Failed to execute 'copy' on 'Bitmap': `，下面只写后半句。

**`TypeError`**

- `options` 不是对象：`parameter 1 is not of type 'object'.`
- `config` 写了不认识的名字：`config has no value "x"; expected one of: alpha8 / rgb565 / argb4444 / argb8888 / rgbaF16 / hardware / rgba1010102`。Android 12 及更早的系统上，列出的名字里没有 `rgba1010102`。
- `config: 'hardware'` 又写了 `isMutable: true`：`a bitmap with config 'hardware' cannot be mutable; give another config`。

**`RangeError`**

内存放不下：`out of memory: cannot allocate the copy`，没有上面那个开头。

**`DOMException`（`InvalidStateError`）**

图已经 [`recycle()`](recycle.md) 了：`the bitmap has been recycled`。

## 说明

- 解码出来的图默认不能改。要在它上面改像素，先 `copy({ isMutable: true })`，改复制出来的那张。
- 新图占一份新的内存。原来的图不再用了，可以 [`recycle()`](recycle.md) 它，马上收回内存。

## 示例

```js
const photo = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'software' });
const same = photo.copy();
const editable = photo.copy({ isMutable: true });
console.log(same === photo, same.config, same.isMutable, editable.isMutable);
editable.eraseColor('#00ff00');
console.log(photo.getPixel(0, 0), editable.getPixel(0, 0));
```

**结果**：控制台先输出 `false argb8888 false true`：`copy()` 得到一张新的图，格式和原来的一样，默认不能改。再输出 `#ff0000 #00ff00`：改复制出来的那张，原来的图不变。

```js
const gpu = await AImageDecoder.decodeBitmap('images/halves.png', { allocator: 'hardware' });
const readable = gpu.copy({ config: 'argb8888' });
console.log(readable.config, readable.getPixel(0, 0));
```

**结果**：控制台输出 `argb8888 #ff0000`。显存里的图读不了像素，复制成 `'argb8888'` 之后就能读。

## 对应的 Android API

`Bitmap.copy(Bitmap.Config config, boolean isMutable)`。写法差在这几处：

- Java 两个参数都必须传；这里写成 `options`，不写 `config` 是原来的格式，不写 `isMutable` 是 `false`。
- `Bitmap.Config.ARGB_8888` 写成 `'argb8888'`，其余同理，见 [`config`](config.md)。
- Java 复制不出来时返回 `null`；这里抛 `RangeError`。
- `config` 是 `HARDWARE`、`isMutable` 是 `true` 时 Java 抛 `IllegalArgumentException`；这里抛 `TypeError`。

## 参见

- [`isMutable`](ismutable.md)：图能不能改
- [`config`](config.md)：像素的格式
- [`setPixels()`](setpixels.md)：在能改的图上写像素
