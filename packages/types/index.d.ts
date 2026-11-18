// @nacrejs/types: type definitions for the Nacre runtime.
//
// This is a **types-only** package with no runtime code: the runtime injects Nacre's APIs into
// globalThis, and this package only declares them so the editor knows what exists.
//
// There is only iOS for now, so the entry references both files. How to split the exports by
// platform will be decided when Android arrives; only then is there a real need, and settling
// the shape now would most likely get it wrong.

/// <reference path="./nacre.d.ts" />
/// <reference path="./ios.d.ts" />
