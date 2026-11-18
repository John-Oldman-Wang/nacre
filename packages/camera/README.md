# `@nacrejs/camera`

Nacre's camera capability: taking a photo with the system camera interface. **`UIImagePickerController` exists only when this package is installed.**

```
packages/camera/
├─ index.d.ts                types: UIImagePickerController, three enums, and the data events carry
├─ nacre-ios.json            manifest: this is a capability package, the name of its framework, and which key it requires the project to write
└─ NacreCamera.xcframework/  the prebuilt framework (a build product, not committed)
```

The source isn't here but in `ios/Capabilities/Camera/`: `ios/` holds the source, `packages/` holds what ships.

## Usage

See the [API reference](../../docs/api/ui-image-picker-controller.md). Three steps: install this package; write `NSCameraUsageDescription` in `ios.infoPlist` in `nacre.config.json`; add one type reference line at the top of the entry file.

## What it requires from the project

The manifest declares `requires.infoPlist: ["NSCameraUsageDescription"]`. This is the sentence shown when the system first asks the user for camera access. Only the person writing the app can write it, so the package doesn't ship the text. If this package is installed and the key is missing, generating the project fails with an error that names this package and this key.

## When it isn't installed

| | |
| --- | --- |
| Generated project | `NacreCamera.framework` isn't embedded and the build product doesn't contain it; Info.plist doesn't need the camera sentence either |
| Runtime | There is no global `UIImagePickerController` class |
| Type checking | `UIImagePickerController` reports `Cannot find name` |

## Taking photos only

Picking from the photo library is a separate package (`@nacrejs/photos`); recording video, scanning codes and drawing your own viewfinder aren't available yet. See "Not possible yet" in the API reference.
