---
type: reference
native: "android.view.accessibility.AccessibilityManager#isAudioDescriptionRequested"
---

# `AccessibilityManager`：`isAudioDescriptionRequested` 属性

**`isAudioDescriptionRequested`** 只读属性表示用户有没有要求视频默认带口述影像。口述影像是视频里一条额外的解说音轨，把画面上发生的事讲出来，给看不清屏幕的用户用。用户在系统的「设置 → 无障碍 → 口述影像」里打开它。

播放视频的 App 有带口述影像的音轨时，这个属性是 `true` 就默认放那一条。

> **注意**：从 Android 13 起才有这个属性。Android 11、12 上没有它，用之前先判断 `'isAudioDescriptionRequested' in manager`。

## 值

布尔值。

- 可读：是。每次读都向系统问一次现在的值。
- 可写：否。给它赋值抛 `TypeError`。
- `true`：用户打开了口述影像。
- `false`：没有打开。
- 用户改了设置时派发 [`audiodescriptionrequestedchange`](audiodescriptionrequestedchange-event.md)。
- 在 Pixel 6（Android 17）上验证过：没打开时读到 `false`；在设置里打开之后读到 `true`，关掉之后又是 `false`。

## 示例

```js
const manager = application.accessibilityManager;

function pickTrack() {
  const wanted = 'isAudioDescriptionRequested' in manager && manager.isAudioDescriptionRequested === true;
  console.log(wanted ? '放带口述影像的音轨' : '放普通的音轨');
}

pickTrack();
manager.addEventListener('audiodescriptionrequestedchange', pickTrack);
```

**效果**

- 控制台先按现在的设置输出一次。
- Android 13 起，用户在设置里打开或关掉口述影像时，再输出一次。Android 11、12 上只输出开头那一次 `放普通的音轨`。

## 对应的 Android API

`AccessibilityManager.isAudioDescriptionRequested()`，改成了只读属性。

## 参见

- [`audiodescriptionrequestedchange`](audiodescriptionrequestedchange-event.md)：它变了
- [`isHighContrastTextEnabled`](ishighcontrasttextenabled.md)：另一项用户的无障碍设置
