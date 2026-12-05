# Building an Android app

Build an Android app that uses Nacre from scratch: four files, a few packages, a few commands, and you can see it on the phone.

## What you need

| | |
| --- | --- |
| Computer | macOS or Linux |
| Node | 20 or later |
| JDK | 17 or later. Gradle, which does the compiling, runs on it |
| Android SDK | Install Android SDK Platform 37 and NDK 29.0.14206865 (you can install them in the SDK Manager of Android Studio, or on the command line with `sdkmanager 'platforms;android-37.0' 'ndk;29.0.14206865'`), and set the environment variable `ANDROID_HOME` to the SDK directory. The `adb` used below is in the SDK's `platform-tools/` |
| Phone | An arm64 phone running Android 11 or later, with "USB debugging" turned on in developer options, connected to the computer with a cable. `adb devices` can list it |

## 1. Create the project directory

A Nacre project needs only three files, plus one for type checking.

```bash
mkdir shop && cd shop && mkdir src
```

`package.json`:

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

The four flags in the `build` line can't be changed; see [Bundling constraints](#bundling-constraints). The `android` line chains generating the project and bundling the JS, and step 3 below uses it.

`nacre.config.json`:

```json
{
  "platform": "android",
  "name": "Shop",
  "applicationId": "com.example.shop"
}
```

These are the three entries you have to write at a minimum: `platform` says this is an Android project, `name` is the name of the project, and `applicationId` is the app's package name, which Android uses to tell apps apart. The name shown on the home screen, the icon, the launch screen and the languages are also written in this file; see [Configuring the app](project-config.md).

`tsconfig.json`:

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

Two entries deserve an explanation: `"lib": ["ESNext"]` has **no `DOM`**, because this runtime has no `window`, `document` or `location`, and including DOM would make them look present in the editor. `"checkJs": true` makes `.js` files really get checked, not just get autocompletion.

`src/main.js`:

```js
/// <reference types="@nacrejs/types/android" />

application.addEventListener('activitycreate', (e) => {
  const label = new TextView();
  label.text = 'Hello';
  label.textSize = 28;
  label.gravity = ['centerHorizontal', 'centerVertical'];
  e.activity.contentView = label;
  console.log('Started');
});
```

**Effect**: the directory contains `package.json`, `nacre.config.json`, `tsconfig.json` and `src/main.js`.

The first line brings in the Android types. You can also write it in `"types": ["@nacrejs/types/android"]` in `tsconfig.json`; write it in one of the two places.

`main.js` runs when the app's process starts, and there is no activity yet at that point. `activitycreate` is dispatched when the system has created an activity (an Activity, the unit of one screen of UI in Android), and the UI is built here and handed to the activity's [`contentView`](../api/activity/contentview.md). For details, see [`application`](../api/application.md) and [Handle activities and their lifecycle](activities.md).

## 2. Install dependencies

```bash
npm install -D @nacrejs/android @nacrejs/cli @nacrejs/types esbuild typescript
```

**Effect**: these five appear in `node_modules/`, and `package.json` gains `devDependencies`.

| Package | What it provides |
| --- | --- |
| `@nacrejs/android` | The compiled runtime, the libraries it depends on, and the template of the launch shell |
| `@nacrejs/cli` | The `nacre` command: generates the Android project from your project |
| `@nacrejs/types` | Types. The Android ones are in `@nacrejs/types/android`; once installed, `TextView`, `application` and the rest get autocompletion in the editor |
| `esbuild` | Bundles your JS into one file |
| `typescript` | Type checking |

```bash
npm run check
```

**Effect**: no output means no problems. Change `'centerVertical'` to `'centerVerticall'` and run it again, and it tells you:

```
src/main.js(7,40): error TS2820: Type '"centerVerticall"' is not assignable to type 'GravityHorizontal | GravityVertical | GravityClip'. Did you mean '"centerVertical"'?
```

Type checking is the first line of defense, and many mistakes **can only be caught by it**: a misspelled property name isn't reported at runtime (see [Native classes](../api/native-classes.md)), so don't skip this step. A project uses the types of one platform only; `@nacrejs/types` and `@nacrejs/types/android` can't be brought in together.

## 3. Generate the project

```bash
npm run android
```

**Effect**: the project gains an `android/` directory, and the bundled JS is in `android/app/src/main/assets/main.js`. What `nacre` prints is:

```
Generated android (runtime: framework)
Next: bundle your JS to android/app/src/main/assets/main.js, then run ./gradlew assembleDebug in that directory
```

This command chains two steps, and you can call them separately to fit them into your own workflow:

```bash
# 1. Generate android/: the launch shell, the Gradle project, resources
npx nacre generate .

# 2. Bundle the JS → android/app/src/main/assets/main.js
npm run build
```

`nacre generate` first checks `nacre.config.json` and the icon and launch screen images in the project; on an error it stops and reports it without touching any file, and the error starts with `nacre:`. For the errors, see [Errors for invalid configuration in Configuring the app](project-config.md#errors-for-invalid-configuration).

## 4. Build and install on the phone

```bash
cd android && ./gradlew assembleDebug
```

**Effect**: `android/app/build/outputs/apk/debug/app-debug.apk` is built. The first time needs a network connection: Gradle itself, the Android build plugin and the build tools are downloaded from the internet, which takes a few minutes; the runtime and the libraries it depends on are in the `@nacrejs/android` package and need no download.

Still in `android/`, install it and open it:

```bash
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

```bash
adb shell am start -n com.example.shop/nacre.app.MainActivity
```

**Effect**: the app opens on the phone, first showing the launch screen, and then "Hello" in the middle of the screen. `com.example.shop` is the `applicationId` written in `nacre.config.json`, and `nacre.app.MainActivity` is the launch shell's activity, the same in every project. This code has not been run on a device as a whole; the commands are what the acceptance run uses on a device.

To see the JS output:

```bash
adb logcat -v raw -s Nacre
```

**Effect**: the output of `console.log()` is all under the tag `Nacre`, including a line `Started`. Press Ctrl+C to exit. `console.warn()` and `console.error()` are here too, at the levels warning and error.

## 5. Change a line and run again

Change `'Hello'` in `src/main.js` to something else, then in the project directory:

```bash
npm run build && cd android && ./gradlew assembleDebug && adb install -r app/build/outputs/apk/debug/app-debug.apk && adb shell am start -n com.example.shop/nacre.app.MainActivity
```

**Effect**: the text on the phone changes accordingly.

The JS is bundled in the install package, so **every time you change it you have to bundle the JS again, compile, and install**. When you change only JS you don't need to regenerate the project; if you change `nacre.config.json`, replace the icon or launch screen images, change a file in `assets/`, or install or uninstall a package that brings a native module, rerun `npm run android`.

## Using Android Studio

You can also open the `android/` directory with Android Studio, pick the connected phone at the top, and click Run. Android Studio builds the same Gradle project, and the JS still needs `npm run build` first. **Not verified on a device.**

## What each thing in the project is

```
shop/
├─ package.json            dependencies and the bundling command
├─ nacre.config.json       the platform, the app's name and package name, and other configuration
├─ tsconfig.json           the type checking configuration
├─ icon-foreground.png     foreground of the app icon (optional)
├─ icon-background.png     background of the app icon (optional)
├─ icon-monochrome.png     single-color image for the themed icon (optional)
├─ launch.png              image in the center of the launch screen (optional)
├─ src/main.js             JS entry point
├─ assets/                 images, fonts, web pages and other resources (optional)
└─ android/                ← generated; don't edit it by hand or commit it
```

The images all go in the project root, with fixed file names and size requirements; see [Configuring the app](project-config.md). Without any of them the app still runs, and the home screen shows the system's default icon.

Files under `assets/` are packed into the install package at generation. For how to read them in JS, see [Read and write files](files.md#use-the-files-the-project-ships); fonts, images and web pages each have their own API for reading `assets/`, described on their own pages.

## `android/` is generated and can be deleted at any time

The whole `android/` directory is generated by `nacre generate` from the template in `@nacrejs/android`. **Editing it by hand is pointless**: the next generation overwrites it.

```bash
rm -rf android && npm run android
```

**Effect**: `android/` reappears, and compiles and installs as usual.

It shouldn't go into version control. `nacre generate` puts a `.gitignore` in `android/` containing `*`, so git already ignores this directory.

## Bundling constraints

Four flags of the `build` command in `package.json` can't be changed:

| Flag | Why |
| --- | --- |
| `--format=iife` | The runtime runs `main.js` as a plain script, and `import` and `export` of ES modules are syntax errors in a plain script |
| `--platform=neutral` | The bundler must not inject Node shims such as `process` and `Buffer`; the runtime doesn't have them |
| No `--minify` | Error line numbers refer to the bundle output, so you have to look them up there; minified output makes that impossible |
| `--charset=utf8` | Chinese stays as is in the output; squashed into escape sequences it is unreadable |

The output location `android/app/src/main/assets/main.js` is also fixed, because the runtime reads from there. Another bundler works too, as long as it meets these conditions. They are also written, machine-readable, in `js` in `node_modules/@nacrejs/android/nacre-android.json`.

## Building a Release package

```bash
cd android && ./gradlew assembleRelease
```

**Effect**: `android/app/build/outputs/apk/release/app-release-unsigned.apk` is built, an unsigned package. To install it on a phone or publish it, sign it first.

A Release package removes Java code that isn't used, but doesn't change class names (no obfuscation), so the stack in a crash can be read directly.

To sign, give Gradle four properties: the path of the signing certificate file (keystore), its password, the alias of the key, and the key's password. Write them in `~/.gradle/gradle.properties`, and regenerating `android/` doesn't affect them:

```
nacre.signing.storeFile=/Users/me/keys/shop.keystore
nacre.signing.storePassword=password of the keystore
nacre.signing.keyAlias=shop
nacre.signing.keyPassword=password of the key
```

You can also pass them with `-P` when building: `./gradlew assembleRelease -Pnacre.signing.storeFile=…`. When all four are given, what is built is a signed package, under `app/build/outputs/apk/release/`; when only some are given, the build stops with this error:

```
nacre: release signing needs all of nacre.signing.storeFile, nacre.signing.storePassword, nacre.signing.keyAlias, nacre.signing.keyPassword; missing nacre.signing.keyPassword
```

The AAB package for publishing on Google Play (`./gradlew bundleRelease`) is **not verified**.

**Include the third-party notices.** Third-party libraries are compiled into the runtime, and the libraries it depends on are packed into your app too, so your app is also distributing this code. Their licenses require that a notice accompany distribution, and the full text is in `node_modules/@nacrejs/android/THIRD-PARTY-NOTICES.md`. The usual practice is to put an "Open source licenses" page in the app and show it there.

## Using a native module

The app's own native code and third-party native SDKs are handed to JS through native modules. Install the package that provides the native module, then regenerate:

```bash
npm install -D <the module's package name> && npm run android
```

**Effect**: generation prints an extra line, `Native modules: <the module's package name>`, and the module's library is added to the app's dependencies. In JS you get it from [`application.nativeModules`](../../api/native-modules.md).

Only packages you write into your own `package.json` count: a library that depends on a module package doesn't quietly make your app gain a native library; if you want it, install it yourself. For how to write a module, see [Write your own native module](native-modules.md).

## Next steps

- [Configuring the app](project-config.md): display name, icon, launch screen, languages, permissions
- [Write your own native module](native-modules.md): bring in your own or third-party native SDKs for JS to call
- [API documentation](../api/README.md): every capability the runtime provides
- [How the runtime works](../api/how-it-works.md): JS and the UI are on the same thread
- [Handle activities and their lifecycle](activities.md): an activity comes, goes, or goes to the background
