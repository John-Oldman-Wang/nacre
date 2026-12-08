# Nacre runtime (iOS)

This directory is **the runtime itself**, the source of the deliverable `Nacre.xcframework`. There is no app here: the acceptance app is in [`acceptance/`](../acceptance/) and the examples are in `examples/`.

For what the runtime can do and how to use it, see the [API reference](../docs/en/ios/api/README.md).

## Requirements

- macOS (Apple Silicon)
- Xcode 26 or later, with an iOS 26 or later simulator installed (Xcode → Settings → Components)
- XcodeGen: `brew install xcodegen`

Combinations verified in practice: Xcode 27.2 with the iOS 27.2 simulator (iPhone Air), and a real iPhone 14 (iOS 27.0.1).

## Running the acceptance suite

```bash
bash ios/scripts/run-sim.sh
```

If you changed native code, run it again with the Release configuration:

```bash
bash ios/scripts/run-sim.sh --release
```

**Both runs must pass.** The shipped `Nacre.xcframework` is a Release build, and some problems only appear with optimization on. For example, when an object is handed over as a raw pointer without being kept alive, in Debug it happens to still be in the autorelease pool, while in Release it is already gone. This has bitten us once.

The script, in order: downloads and verifies V8 → generates the runtime project → bundles the acceptance JS into `acceptance/dist/main.js` → generates the acceptance app's `ios/` and its Xcode project with the CLI from [`@nacrejs/ios`](../packages/ios/README.md) → builds → installs it in the simulator and launches it. JS `console` output shows up in the terminal (Ctrl+C to quit).

Run another Nacre project, for example one made with `nacre create` (with `--runtime=framework` it uses the prebuilt `Nacre.xcframework`, which is what users get):

```bash
bash ios/scripts/run-sim.sh ~/my-app --runtime=framework
```

Choose a simulator:

```bash
NACRE_SIM=<simulator UDID> bash ios/scripts/run-sim.sh
```

To debug in Xcode, open the acceptance project. It pulls in the runtime project as a subproject, so a changed line of C++ takes effect on the next build:

```bash
bash ios/scripts/fetch-v8.sh                 # download the prebuilt V8 into Vendor/v8 (once)
(cd ios && xcodegen generate)
bash ios/scripts/build-js.sh acceptance      # bundle into acceptance/dist/main.js
node packages/cli/bin/nacre.js generate acceptance --runtime=source   # also generates the Xcode project
open acceptance/ios/Nacre.xcodeproj
```

## Layout

```
ios/
├─ project.yml              XcodeGen project: one target for the core, one per split-out capability
├─ Runtime/                 The core: source of Nacre.framework
│  ├─ Nacre.h               umbrella header: **this is the public surface**
│  ├─ NacreRuntime.h/.mm    runtime entry point: starts V8, wires things up, forwards events
│  ├─ NacreExtension.h      interface for capability packages (private header)
│  ├─ Bridge/               capability bindings, one .mm per capability area (internal)
│  └─ Builtin/parts/        iOS built-in scripts, one part per capability area, bundled into the framework
│                           (the engine and the Web-standard built-in scripts live in core/ at the
│                           repository root, shared by both platforms, and are bundled into this framework too)
├─ Capabilities/            Capabilities split out of the core, each its own framework
│  └─ Keychain/             source of NacreKeychain.framework: the .mm and its own Builtin/parts/
├─ Vendor/v8/               downloaded by fetch-v8.sh, not committed
└─ scripts/
   ├─ fetch-v8.sh             download and verify V8
   ├─ build-js.sh             bundle a project's JS
   ├─ build-xcframework.sh    build the deliverable Nacre.xcframework
   ├─ check-api.sh            three-way symbol check
   └─ run-sim.sh              build and run in the simulator in one step
```

The public surface is only `Nacre.h` and the headers it `#import`s. `NacreExtension.h` is a second surface, for capability packages that were split out. Its visibility is private (it goes into `PrivateHeaders`, so ordinary hosts don't see it). Adding a public interface takes two changes: a line in the umbrella header, and marking that header public in `project.yml`.

## V8

- Version 14.9.207.39, the prebuilt static libraries published by [NativeScript/v8-buildscripts](https://github.com/NativeScript/v8-buildscripts) (lite mode, i.e. jitless)
- arm64 only: `Vendor/v8/lib/iphoneos` for devices, `Vendor/v8/lib/iphonesimulator` for the simulator
- Don't pass `--jitless`, and there's no need: lite mode implies it, and the flag is read-only
- `fetch-v8.sh` verifies the download against **SHA256 values hard-coded in the script**. It doesn't use the release's own `SHA256SUMS`: a checksum that comes from the same place as the file can't protect against the asset being replaced. When upgrading V8, update the hashes in the script too
- V8 needs no predefined build macros: `v8config.h` works out `V8_TARGET_ARCH_ARM64` and `V8_TARGET_OS_IOS` by itself, and `V8_COMPRESS_POINTERS` and `V8_ENABLE_SANDBOX`, which decide the object layout, are off in this prebuilt package and not defined by the consumer either, so both sides agree. **Check these two macros again whenever the V8 build changes**

## JS runs on the main thread

It is the same thread as UIKit, so reading layout synchronously and synchronous callbacks just work. The host sets the main thread's stack to 8 MB with `-Wl,-stack_size,0x800000` (the default on devices is 1 MB, which isn't enough for V8).
