---
type: reference
native: "android.app.Activity#setVolumeControlStream"
---

# `Activity`：`volumeControlStream` 属性

**`volumeControlStream`** 属性是这个页面在前台时，手机上的音量键调哪一种声音的音量。

Android 把声音分成几种，每种有自己的音量：媒体（音乐、视频、游戏）、铃声、闹钟、通知、通话等等。音乐播放器、游戏这类页面把它设成 `'music'`，页面在前台时按音量键调的就是媒体的音量，不管这时有没有在放声音。

## 值

`null`，或者下面的字符串之一：

| 取值 | 音量键调的是 |
| --- | --- |
| `null` | 由系统决定，按现在在播放的声音定 |
| `'music'` | 媒体的音量：音乐、视频、游戏 |
| `'ring'` | 铃声的音量 |
| `'alarm'` | 闹钟的音量 |
| `'notification'` | 通知的音量 |
| `'voiceCall'` | 通话的音量 |
| `'system'` | 系统提示音的音量 |
| `'dtmf'` | 拨号按键音的音量 |
| `'accessibility'` | 无障碍的音量：读屏念内容的声音 |
| `'assistant'` | 语音助手的音量。Android 17 起才有 |

- 可读：是。读回的是写进去的值。
- 可写：是。写 `undefined` 和写 `null` 一样。
- 默认值：`null`。
- 只在这个页面在前台时起作用。按音量键真的调了这一种声音的音量，**未在真机验证**。
- 只有 JS 自己会改它，所以没有变化事件。
- 页面销毁之后照样能读能写，读回最后写进去的值，但不再起作用。

### 写错时

不抛异常。控制台输出一条警告，列出全部可用的名字，值不变：

```
[Nacre] volumeControlStream has no value "loud"; expected one of: voiceCall / system / ring / music / alarm / notification / dtmf / accessibility / assistant, ignored
```

这是 Android 17 上的警告。更老的系统上列表里没有 `assistant`，写 `'assistant'` 也是打警告、值不变。

## 示例

```js
application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  activity.volumeControlStream = 'music';
  console.log(activity.volumeControlStream);
});
```

**效果**

- 控制台输出 `music`。
- 这个页面在前台时，用户按音量键，调的是媒体的音量。**未在真机验证。**

## 对应的 Android API

`Activity.setVolumeControlStream(int)`、`getVolumeControlStream()`，合成了一个可读写的属性。取值是 `AudioManager.STREAM_*` 去掉前缀：`STREAM_VOICE_CALL` 写成 `'voiceCall'`，其余同理。Java 用 `AudioManager.USE_DEFAULT_STREAM_TYPE` 表示由系统决定，这里用 `null`。

## 参见

- [`screenBrightness`](screenbrightness.md)：页面在前台时的屏幕亮度
- [`Activity`](../activity.md)
