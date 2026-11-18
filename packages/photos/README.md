# `@nacrejs/photos`

Nacre's photo library capability: picking images from the photo library and saving images to it. **`PHPickerViewController`, `PHPhotoLibrary` and the related classes exist only when this package is installed.**

```
packages/photos/
├─ index.d.ts                types: six classes, five enums, and the data events carry
├─ nacre-ios.json            manifest: this is a capability package, the name of its framework, and which Info.plist key the project must write
└─ NacrePhotos.xcframework/  the prebuilt framework (a build product, not committed)
```

The source isn't here but in `ios/Capabilities/Photos/`, the same relationship as between `ios/` and `packages/ios/`: `ios/` holds the source, `packages/` holds what ships.

## Usage

See the [API reference](../../docs/api/photos.md). Install it, add one type reference line, write a usage description for saving images in `nacre.config.json`, and it's ready to use.

## What the project must write

The manifest declares one requirement:

```json
"requires": { "infoPlist": ["NSPhotoLibraryAddUsageDescription"] }
```

This is the sentence the user sees in the system permission prompt when an image is saved. Only the person writing the app can write it, so the package doesn't ship the text; the project writes it in `ios.infoPlist` in `nacre.config.json`. If it's missing, generating the project fails with an error that names this package and this key. For how to write it, see [Configuring the app](../../docs/guides/project-config.md#写权限文案).

Picking images needs no permission. But installing this package still requires the sentence: the App Store upload check looks at whether the binary contains photo library symbols, not at whether the code uses them.

## When it isn't installed

| | |
| --- | --- |
| Generated project | `NacrePhotos.framework` isn't embedded; the build product doesn't contain it and doesn't link PhotosUI or Photos |
| Runtime | The six classes, such as `PHPickerViewController` and `PHPhotoLibrary`, aren't on the global object (`typeof PHPickerViewController` is `'undefined'`) |
| Type checking | `new PHPickerConfiguration()` reports `Cannot find name 'PHPickerConfiguration'` |

All three agree.

## Why it doesn't reference `@nacrejs/types` itself

For the same reason as `@nacrejs/keychain`: `NSObject`, `UIViewController` and `UIImage`, which `index.d.ts` uses, are global types declared by `@nacrejs/types`, and an entry file that uses Nacre already references it. With a triple-slash reference here as well, TypeScript can't find it when the package is linked in with `file:` or a workspace (`TS2688`). The relationship between the two packages is stated in `peerDependencies`.
