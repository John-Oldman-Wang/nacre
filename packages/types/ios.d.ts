// iOS native symbols. Exposed bare on the global object under their ObjC class names, with no
// namespace: ObjC class prefixes (NS / UI / CA / CL…) already act as namespaces, and another
// layer would be a double prefix.
//
// What this layer promises is **capability parity**, not identical API shapes: whatever iOS can
// do, JS must be able to do too, but how it is expressed in JS is up to us. Two settled rules:
//
//   Method name = first part of the selector + an options object whose keys are the ObjC
//   selector parts verbatim
//     insertSubview:atIndex:  →  view.insertSubview(box, { atIndex: 0 })
//
//   Enums = strings, named after the ObjC constant without its type prefix, first letter
//   lowercased
//     NSTextAlignmentCenter   →  'center'
//
// The one-to-one correspondence is based on ios/Runtime/Builtin/nacre.js and
// ios/Runtime/NacreRuntime.mm; run ios/scripts/check-api.sh to check it after changes.

// Split into several files by capability domain; this file is only the entry point.

/// <reference path="./ios/enums.d.ts" />
/// <reference path="./ios/structs.d.ts" />
/// <reference path="./ios/base.d.ts" />
/// <reference path="./ios/error.d.ts" />
/// <reference path="./ios/resources.d.ts" />
/// <reference path="./ios/scene.d.ts" />
/// <reference path="./ios/application.d.ts" />
/// <reference path="./ios/view.d.ts" />
/// <reference path="./ios/layout.d.ts" />
/// <reference path="./ios/layer.d.ts" />
/// <reference path="./ios/path.d.ts" />
/// <reference path="./ios/animation.d.ts" />
/// <reference path="./ios/property-animator.d.ts" />
/// <reference path="./ios/control.d.ts" />
/// <reference path="./ios/gesture.d.ts" />
/// <reference path="./ios/trait.d.ts" />
/// <reference path="./ios/device.d.ts" />
/// <reference path="./ios/pasteboard.d.ts" />
/// <reference path="./ios/feedback.d.ts" />
/// <reference path="./ios/storage.d.ts" />
/// <reference path="./ios/filesystem.d.ts" />
/// <reference path="./ios/textinput.d.ts" />
/// <reference path="./ios/web.d.ts" />
/// <reference path="./ios/value-controls.d.ts" />
/// <reference path="./ios/indicators.d.ts" />
/// <reference path="./ios/alerts.d.ts" />
/// <reference path="./ios/popover.d.ts" />
/// <reference path="./ios/effects.d.ts" />
/// <reference path="./ios/text-view.d.ts" />
/// <reference path="./ios/bars.d.ts" />
/// <reference path="./ios/collection.d.ts" />
/// <reference path="./ios/appearance.d.ts" />
/// <reference path="./ios/attributed-string.d.ts" />
/// <reference path="./ios/system-controls.d.ts" />
/// <reference path="./ios/view-additions.d.ts" />
/// <reference path="./ios/navigation-additions.d.ts" />
/// <reference path="./ios/bundle.d.ts" />
/// <reference path="./ios/locale.d.ts" />
/// <reference path="./ios/screen.d.ts" />
/// <reference path="./ios/page-overrides.d.ts" />
/// <reference path="./ios/layer-transform.d.ts" />
/// <reference path="./ios/marked-text.d.ts" />
/// <reference path="./ios/drag-target.d.ts" />
/// <reference path="./ios/network.d.ts" />
/// <reference path="./ios/accessibility.d.ts" />
/// <reference path="./ios/shadow-path.d.ts" />
/// <reference path="./ios/background-task.d.ts" />
/// <reference path="./ios/text-view-should.d.ts" />
/// <reference path="./ios/barcode-detector.d.ts" />
/// <reference path="./ios/uname.d.ts" />
/// <reference path="./ios/scroll-zoom.d.ts" />
/// <reference path="./ios/sheet.d.ts" />
