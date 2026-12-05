# 建一个 Android App

从零建一个用 Nacre 的 Android App：四个文件，装几个包，跑几条命令，手机上就能看到。

## 需要什么

| | |
| --- | --- |
| 电脑 | macOS 或 Linux |
| Node | 20 或更新 |
| JDK | 17 或更新。编译用的 Gradle 跑在它上面 |
| Android SDK | 装好 Android SDK Platform 37 和 NDK 29.0.14206865（Android Studio 的 SDK Manager 里能装，命令行是 `sdkmanager 'platforms;android-37.0' 'ndk;29.0.14206865'`），并把环境变量 `ANDROID_HOME` 设成 SDK 的目录。下面用到的 `adb` 在 SDK 的 `platform-tools/` 里 |
| 手机 | Android 11 或更新、arm64 的手机，在开发者选项里打开「USB 调试」，用线连着电脑。`adb devices` 能列出它 |

## 1. 建项目目录

一个 Nacre 项目只有三个文件是必须的，加上一个管类型检查的。

```bash
mkdir shop && cd shop && mkdir src
```

`package.json`：

```json
{
  "name": "shop",
  "private": true,
  "type": "module",
  "scripts": {
    "build": "esbuild src/main.js --bundle --format=iife --platform=neutral --charset=utf8 --outfile=android/app/src/main/assets/main.js",
    "check": "tsc --noEmit",
    "android": "nacre generate . && npm run build"
  }
}
```

`build` 那一行的四个参数不能改，见[打包的硬约束](#打包的硬约束)。`android` 那一行把生成工程和打包 JS 串在了一起，下面第 3 步会用到。

`nacre.config.json`：

```json
{
  "platform": "android",
  "name": "Shop",
  "applicationId": "com.example.shop"
}
```

这是最少要写的三项：`platform` 说这是一个 Android 项目，`name` 是工程的名字，`applicationId` 是 App 的包名，Android 用它区分不同的 App。桌面上显示的名字、图标、启动屏、语言也写在这个文件里，见[配置 App](project-config.md)。

`tsconfig.json`：

```json
{
  "compilerOptions": {
    "target": "ESNext",
    "lib": ["ESNext"],
    "module": "Preserve",
    "moduleResolution": "bundler",
    "strict": true,
    "noEmit": true,
    "allowJs": true,
    "checkJs": true,
    "types": []
  },
  "include": ["src/**/*.js"]
}
```

两项值得解释：`"lib": ["ESNext"]` 里**没有 `DOM`**，这个运行时没有 `window`、`document`、`location`，带上 DOM 会让它们在编辑器里看着存在。`"checkJs": true` 让 `.js` 文件也被真的检查，不只是有补全。

`src/main.js`：

```js
/// <reference types="@nacrejs/types/android" />

application.addEventListener('activitycreate', (e) => {
  const label = new TextView();
  label.text = '你好';
  label.textSize = 28;
  label.gravity = ['centerHorizontal', 'centerVertical'];
  e.activity.contentView = label;
  console.log('起来了');
});
```

**效果**：目录里有 `package.json`、`nacre.config.json`、`tsconfig.json` 和 `src/main.js`。

第一行让 Android 的类型进来，也可以改写在 `tsconfig.json` 的 `"types": ["@nacrejs/types/android"]` 里，两处写一处就行。

`main.js` 在 App 的进程启动时执行，这时还没有页面。`activitycreate` 在系统建好一个页面（Activity，Android 里一屏界面的单位）时派发，界面在这里建、交给页面的 [`contentView`](../api/activity/contentview.md)。详见 [`application`](../api/application.md) 和[处理页面和它的生命周期](activities.md)。

## 2. 装依赖

```bash
npm install -D @nacrejs/android @nacrejs/cli @nacrejs/types esbuild typescript
```

**效果**：`node_modules/` 里多了这五样，`package.json` 里多出 `devDependencies`。

| 包 | 给什么 |
| --- | --- |
| `@nacrejs/android` | 编译好的运行时、它依赖的库，和启动壳的模板 |
| `@nacrejs/cli` | 命令 `nacre`：从你的项目生成 Android 工程 |
| `@nacrejs/types` | 类型。Android 的在 `@nacrejs/types/android`，装上之后编辑器里 `TextView`、`application` 这些就有补全了 |
| `esbuild` | 把你的 JS 打成一个文件 |
| `typescript` | 类型检查 |

```bash
npm run check
```

**效果**：没有输出，就是没问题。把 `'centerVertical'` 改成 `'centerVerticall'` 再跑，它会告诉你：

```
src/main.js(7,40): error TS2820: Type '"centerVerticall"' is not assignable to type 'GravityHorizontal | GravityVertical | GravityClip'. Did you mean '"centerVertical"'?
```

类型检查是第一道防线，很多错**只有它查得出来**：属性名拼错了运行时不会报（见[原生类](../api/native-classes.md)），所以别跳过这一步。一个项目只用一个平台的类型，`@nacrejs/types` 和 `@nacrejs/types/android` 不能一起引。

## 3. 生成工程

```bash
npm run android
```

**效果**：项目里多出一个 `android/` 目录，打包好的 JS 在 `android/app/src/main/assets/main.js`。`nacre` 打出的是：

```
Generated android (runtime: framework)
Next: bundle your JS to android/app/src/main/assets/main.js, then run ./gradlew assembleDebug in that directory
```

这条命令是两步串起来的，要接进自己的流程可以分开调：

```bash
# 1. 生成 android/：启动壳、Gradle 的工程、资源
npx nacre generate .

# 2. 打包 JS → android/app/src/main/assets/main.js
npm run build
```

`nacre generate` 先检查 `nacre.config.json` 和项目里的图标、启动屏的图，有错就停下、报错，什么文件都不动，报错以 `nacre:` 开头。各种报错见[配置 App 的「写错时的报错」](project-config.md#写错时的报错)。

## 4. 编译，装到手机上

```bash
cd android && ./gradlew assembleDebug
```

**效果**：编出 `android/app/build/outputs/apk/debug/app-debug.apk`。第一次要联网：Gradle 本身、Android 的编译插件和编译工具从网上下载，要几分钟；运行时和它依赖的库在 `@nacrejs/android` 的包里，不用下载。

还在 `android/` 里，装上并打开：

```bash
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

```bash
adb shell am start -n com.example.shop/nacre.app.MainActivity
```

**效果**：手机上打开 App，先是启动屏，然后屏幕正中显示「你好」。`com.example.shop` 是 `nacre.config.json` 里写的 `applicationId`，`nacre.app.MainActivity` 是启动壳的页面，每个项目都一样。这段代码没有作为一个整体在真机上运行过；命令是验收在真机上用的。

看 JS 的输出：

```bash
adb logcat -v raw -s Nacre
```

**效果**：`console.log()` 的输出都在标签 `Nacre` 下，里面有一行 `起来了`。按 Ctrl+C 退出。`console.warn()`、`console.error()` 也在这里，级别分别是警告和错误。

## 5. 改一行再跑

把 `src/main.js` 里的 `'你好'` 改成别的，然后在项目目录里：

```bash
npm run build && cd android && ./gradlew assembleDebug && adb install -r app/build/outputs/apk/debug/app-debug.apk && adb shell am start -n com.example.shop/nacre.app.MainActivity
```

**效果**：手机上的文字跟着变。

JS 打在安装包里，**每次改了都要重新打包 JS、编译、装上**。只改 JS 时不用重新生成工程；改了 `nacre.config.json`、换了图标或启动屏的图、改了 `assets/` 里的文件、装了或卸了带原生模块的包，要重新跑 `npm run android`。

## 用 Android Studio

也可以用 Android Studio 打开 `android/` 目录，在顶上选连着的手机，点运行。Android Studio 编的是同一个 Gradle 工程，JS 照样要先 `npm run build`。**未在真机验证。**

## 项目里每样东西是什么

```
shop/
├─ package.json            依赖和打包命令
├─ nacre.config.json       平台、App 的名字和包名，以及其他配置
├─ tsconfig.json           类型检查的配置
├─ icon-foreground.png     App 图标的前景（可选）
├─ icon-background.png     App 图标的背景（可选）
├─ icon-monochrome.png     主题图标用的单色图（可选）
├─ launch.png              启动屏正中的图（可选）
├─ src/main.js             JS 入口
├─ assets/                 图片、字体、网页这类资源（可选）
└─ android/                ← 生成的，不要手改，也不要提交
```

几张图都放在项目的根目录，文件名固定，尺寸有要求，见[配置 App](project-config.md)。都不放时 App 照常能跑，桌面上是系统默认的图标。

`assets/` 下的文件在生成时打进安装包。JS 里读它们的写法见[读写文件](files.md#用项目里带的文件)；字体、图片、网页各有读 `assets/` 的 API，见各自的页面。

## `android/` 是生成的，随时可以删掉

`android/` 整个目录由 `nacre generate` 从 `@nacrejs/android` 里的模板生成。**手改它没有意义**，下次生成就被盖掉。

```bash
rm -rf android && npm run android
```

**效果**：`android/` 重新出现，照常能编、能装。

它不该进版本库。`nacre generate` 在 `android/` 里放了一个 `.gitignore`，内容是 `*`，git 已经不管这个目录了。

## 打包的硬约束

`package.json` 里 `build` 那条命令有四个参数不能改：

| 参数 | 为什么 |
| --- | --- |
| `--format=iife` | 运行时把 `main.js` 当普通脚本执行，ES 模块的 `import`、`export` 在普通脚本里是语法错误 |
| `--platform=neutral` | 不让打包器注入 `process`、`Buffer` 这些 Node 的垫片，运行时里没有它们 |
| 不加 `--minify` | 报错的行号是打包产物里的行号，要到产物里去对，压缩了就没法对 |
| `--charset=utf8` | 中文原样留在产物里，压成转义序列就没法读了 |

输出的位置 `android/app/src/main/assets/main.js` 也是固定的，运行时从这里读。用别的打包器也行，满足这几条即可。这几条也写在 `node_modules/@nacrejs/android/nacre-android.json` 的 `js` 里，机器可读。

## 编 Release 包

```bash
cd android && ./gradlew assembleRelease
```

**效果**：编出 `android/app/build/outputs/apk/release/app-release-unsigned.apk`，一个没签名的包。要装到手机上或者发布出去，先签名。

Release 包会去掉没用到的 Java 代码，但不改类名（不混淆），崩溃时的堆栈直接能读。

要签名，给 Gradle 四个属性：签名证书文件（keystore）的路径、它的密码、密钥的别名、密钥的密码。写在 `~/.gradle/gradle.properties` 里，`android/` 重新生成也不受影响：

```
nacre.signing.storeFile=/Users/me/keys/shop.keystore
nacre.signing.storePassword=证书文件的密码
nacre.signing.keyAlias=shop
nacre.signing.keyPassword=密钥的密码
```

也可以编的时候用 `-P` 传：`./gradlew assembleRelease -Pnacre.signing.storeFile=…`。四个都给了，编出来的是签好名的包，在 `app/build/outputs/apk/release/` 下；只给了一部分时编译停下，报错：

```
nacre: release signing needs all of nacre.signing.storeFile, nacre.signing.storePassword, nacre.signing.keyAlias, nacre.signing.keyPassword; missing nacre.signing.keyPassword
```

上架 Google Play 用的 AAB 包（`./gradlew bundleRelease`）**未验证**。

**带上第三方声明。** 运行时里编进了第三方的库，它依赖的库也打进你的 App，你的 App 就也在分发这些代码。它们的许可要求分发时附上声明，全文在 `node_modules/@nacrejs/android/THIRD-PARTY-NOTICES.md`。通常的做法是在 App 里放一个「开源许可」页，把它显示出来。

## 用原生模块

App 自己的原生代码和第三方的原生 SDK 通过原生模块交给 JS。提供原生模块的包装上之后重新生成：

```bash
npm install -D <模块的包名> && npm run android
```

**效果**：生成时多一行 `Native modules: <模块的包名>`，模块的库被加进 App 的依赖。JS 里从 [`application.nativeModules`](../../api/native-modules.md) 拿到它。

只认你自己写进 `package.json` 的包：某个库依赖了一个模块包，不会让你的 App 悄悄多一个原生库，要用就自己装。怎么写一个模块，见[写自己的原生模块](native-modules.md)。

## 接下来

- [配置 App](project-config.md)：显示名、图标、启动屏、语言、权限
- [写自己的原生模块](native-modules.md)：把你自己的或者第三方的原生 SDK 接进来给 JS 调
- [API 文档](../api/README.md)：运行时提供的全部能力
- [运行时怎么工作](../api/how-it-works.md)：JS 和界面在同一个线程上
- [处理页面和它的生命周期](activities.md)：页面来了、走了、进了后台
