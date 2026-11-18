# `@nacrejs/ios`

Nacre's iOS deliverable: "what goes into `ios/`". **This package has no commands**; it is read by [`@nacrejs/cli`](../cli/README.md). Once it is installed in a project, `nacre generate` takes the runtime, the launch shell and the manifest from the project's `node_modules/@nacrejs/ios` and generates `ios/`.

```
packages/ios/
├─ template/              the originals of the files in the generated ios/: the launch shell
├─ nacre-ios.json         the conditions the host project must satisfy, machine-readable
└─ Nacre.xcframework/     the compiled runtime (a build product, not committed)
```

## What a Nacre project looks like

```
<project>/
├─ package.json
├─ nacre.config.json      the app's name and bundle ID
├─ icon.png               the app icon (optional); can also be icon.icon
├─ launch.png             the image on the launch screen (optional); or replace the whole thing with launch.storyboard
├─ src/main.js            the JS entry point
├─ assets/                images and other resources, placed in JS/assets/ in the app bundle
└─ ios/                   ← generated; keep it out of version control, delete and regenerate it at any time
```

`nacre.config.json` has only two required entries for now:

```json
{ "name": "Hello", "bundleId": "com.example.hello" }
```

Optional: `displayName`, `version`, `buildNumber`, `deploymentTarget`, `launchScreen` (the launch screen's background color, see below), and four entries under `ios`:

| Setting | What it is |
| --- | --- |
| `ios.languages` | Which languages the app supports; the first one is the default. One localization directory is generated per language |
| `ios.urlSchemes` | Which custom URL schemes the app handles (`myapp://…`). Written to `CFBundleURLTypes` in Info.plist |
| `ios.infoPlist` | Keys and values written into Info.plist. Text can be written per language |
| `ios.entitlements` | The app's entitlements |

`displayName` can be written per language too. For usage and the error for each kind of mistake, see [Configuring the app](../../docs/guides/project-config.md).

## App icon

The icon isn't set in `nacre.config.json`. It uses a conventional file name in the project root:

| File | What it is | Where it goes in the generated project |
| --- | --- | --- |
| `icon.icon` | An Icon Composer icon file (a directory) | `App/AppIcon.icon` |
| `icon.png` | A 1024×1024 PNG | `App/Assets.xcassets/AppIcon.appiconset/` |

- If both exist, `icon.icon` is used. File names are compared exactly; a name with the wrong case isn't recognized.
- **Without either, the app has no icon**: no error, no warning, and the template has no default image. The icon name build setting is then an empty string.
- If one is present but unusable (`icon.png` isn't 1024×1024 or isn't a PNG, `icon.icon` isn't a directory or has no `icon.json` inside), generation fails with an error.

## Launch screen

A background color plus a centered image, each optional:

| What you provide | Where | Where it goes in the generated project |
| --- | --- | --- |
| Background color | `launchScreen` at the top level of `nacre.config.json`: `"#0A84FF"`, or `{ "light": "#FFFFFF", "dark": "#000000" }` | The color set `LaunchBackground` in the asset catalog |
| Image | `launch.png` in the project root, treated as a 3x image | The image set `LaunchLogo` in the asset catalog (with only a 3x entry) |
| Your own launch screen | `launch.storyboard` in the project root | `App/LaunchScreen.storyboard` (copied as is) |

- With a background color or an image: an `App/LaunchScreen.storyboard` is generated (the image is centered, and scaled down proportionally to fit when it is larger than the screen), and Info.plist points to it with `UILaunchStoryboardName`.
- With `launch.storyboard`: it is used as a whole, and the other two are ignored. Images it references go in `assets/`, with the image name written as `JS/assets/name`.
- With none of them: as before, Info.plist has an empty `UILaunchScreen`. No error, no warning.
- A `launchScreen` that can't be recognized is treated as absent, with no error or warning: a color value that isn't `#` followed by 6 or 3 hex digits, one with alpha, `light` / `dark` with one of the two missing, or one written under `ios`. Extra keys in the object are ignored.
- An unusable `launch.png` fails generation with an error: it isn't a PNG, or it has more than 4 million pixels (when the image is too large the system doesn't draw the launch screen, and the whole screen is black).

## Capability package manifests

A capability package also has a `nacre-ios.json` at its root; the CLI uses it to recognize the package as a capability package:

```json
{
  "capability": "local-authentication",
  "target": "NacreLocalAuthentication",
  "xcframework": "NacreLocalAuthentication.xcframework",
  "requires": {
    "runtimeVersion": "0.1.0",
    "infoPlist": ["NSFaceIDUsageDescription"],
    "entitlements": []
  }
}
```

`requires.infoPlist` and `requires.entitlements` list **key names**: the package requires the project to write these keys in `nacre.config.json`. The project writes the contents and the package doesn't ship them: a usage description is a sentence for the end user, and a package can't write it for the app. If the project hasn't written them, generation fails with an error that names them.

Third-party native modules are the same kind of package (for how to write one, see [Writing your own native module](../../docs/guides/native-modules.md)). The manifest also recognizes these entries:

| Entry | What it is |
| --- | --- |
| `target` | The target name in the runtime project, used when referencing the runtime source. **Only packages in the runtime repository have it**; third-party packages leave it out and use their `xcframework` in both modes |
| `vendoredFrameworks` | Third-party prebuilt frameworks shipped with the package: `.xcframework`s in the package directory, as a list of relative paths. On generation they are copied into `ios/` and, like the package's own framework, embedded in the app and signed. Only dynamic ones are accepted; static libraries must be linked in when building the package's own framework |
| `systemFrameworks` | System frameworks (`Name.framework`) and system libraries (`libName.tbd`) the app must link. When several packages need the same one, it is written only once |

If these entries are wrong (not an array, a path that doesn't exist, points outside the package or isn't an `.xcframework`, a static library inside, two packages shipping a framework with the same name, a system framework written in the wrong form), generation fails with an error that names the package.

## Generating

The command is in [`@nacrejs/cli`](../cli/README.md), and so are its tests. In a project with both packages installed:

```bash
npx nacre generate . [--runtime=framework|source]
```

To run it directly in this repository:

```bash
node packages/cli/bin/nacre.js generate <project-dir> [--runtime=framework|source]
```

| `--runtime` | What the project uses | Who uses it |
| --- | --- | --- |
| `framework` (default) | The prebuilt `Nacre.xcframework` | Users |
| `source` | The runtime's Xcode project as a subproject | Us: a changed line of C++ takes effect on the next build |

After generating, two more steps: bundle your JS into `ios/JS/main.js`, then run `xcodegen generate` inside `ios/`. `ios/scripts/run-sim.sh` chains these steps together.

## What's in `nacre-ios.json`

The CLI reads it to configure the project. **It is data rather than documentation**, because the CLI can't read prose.

| Field | What it is |
| --- | --- |
| `deploymentTarget`, `architectures`, `excludedArchitectures` | What the runtime supports |
| `appSettings` | **Build settings the host must apply**; the framework can't do it for them, see below |
| `projectSettings` | Project-level build settings |
| `js` | How the JS is bundled, where it goes, and what the resource directory is called |

Leaving out any of the three entries in `appSettings` breaks something:

- `-Wl,-stack_size,0x800000` in `OTHER_LDFLAGS`: JS runs on the main thread, the main thread's stack on devices is only 1 MB by default, and V8 assumes a stack limit of about 1 MB, which leaves no headroom. This flag is written into `LC_MAIN`, and **only the main executable has `LC_MAIN`**, so a framework can't carry it.
- `ENABLE_DEBUG_DYLIB: NO`: if it isn't turned off, the linker rejects the flag above with `-stack_size option can only be used when linking a main executable`.
- `TARGETED_DEVICE_FAMILY: 1`: iPhone only.

## Capability packages

Capabilities that aren't in the core are each a separate package (for now only `@nacrejs/keychain`), holding its own manifest, types and prebuilt framework. **They aren't in this package**: `Nacre.xcframework` is only the core.

When the CLI generates the project it looks at the project's `package.json`: every package among the **direct dependencies** that carries a `nacre-ios.json` with a `capability` field has its framework added to the project. Installing it is the declaration; there is no need to write it anywhere else.

```json
{
  "capability": "keychain",
  "requires": { "runtimeVersion": "0.1.0" },
  "target": "NacreKeychain",
  "xcframework": "NacreKeychain.xcframework"
}
```

| Field | What it is |
| --- | --- |
| `capability` | The capability's name. A package is recognized as a capability package only if it has this field |
| `requires.runtimeVersion` | The runtime version it needs. If it doesn't match this package's `runtimeVersion`, **generation fails with an error** |
| `target` | Used when referencing the runtime source: the target name in the runtime project |
| `xcframework` | Used when referencing prebuilt products: the file name in the capability package's directory |

In three cases the CLI stops instead of silently skipping: a dependency is listed but not installed (there is no way to know whether it is a capability package), the manifest is missing `target` or `xcframework`, or the versions don't match.

## The privacy manifest travels with the xcframework

Each slice of `Nacre.xcframework` carries its own `PrivacyInfo.xcprivacy`, which declares the required-reason APIs the runtime uses (three categories: UserDefaults, file timestamps, and system boot time).

**The host can't do this for it.** Apple states that third-party SDKs can't rely on the host app's manifest to report themselves, and that the manifest must be at the root of the dynamic library's own bundle. So the user's app **doesn't need** to add anything for the runtime; testing confirmed that the app's main executable doesn't touch a single required-reason symbol.

The app may still need a manifest of its own to declare `NSPrivacyTracking` and `NSPrivacyCollectedDataTypes`, but that is about what data the app collects and has nothing to do with the runtime.

## The manifest is the contract between this package and the command

The command (`@nacrejs/cli`) only reads the manifest and makes no assumptions about the template. The manifest carries a format version, `manifestVersion`: it is bumped whenever the manifest format changes, and a command that meets a version it doesn't know stops and says which package to upgrade instead of guessing.

The template and the runtime are in the same package, at the same version. That way the template is used every day: the `ios/` of the acceptance app and of `examples/hello/` are both generated from it, so if the template drifts, the acceptance suite catches it the same day. Expo got burned by this: their template can be swapped but they don't recommend it, because the generator makes "undocumented assumptions" about the template files.

Other tools can also read the same `nacre-ios.json` to generate a project; `@nacrejs/cli` isn't required.

## Not possible yet

| What you want to do | Where it stands |
| --- | --- |
| A PNG icon per appearance, a separate icon for debug builds, alternate icons switched at runtime | Not done. The icon can only be `icon.icon` or `icon.png` |
| A different launch screen image in dark mode, controlling when the launch screen goes away | Not done |
| Using it without installing XcodeGen | It generates `project.yml`, so `xcodegen` still has to run once. A real CLI should produce the `.xcodeproj` directly |
| Letting the host app expose its own native code to JS | There is no extension point. This is a big missing piece of the delivery model |
| Publishing to npm | `private: true`, and `Nacre.xcframework` isn't in the package yet. **There are no plans to publish at this stage**; that waits until the first version fills in the basic capabilities |

---

← Back to the [API reference](../../docs/api/README.md)
