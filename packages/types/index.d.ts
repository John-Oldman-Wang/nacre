// @nacrejs/types: type definitions for the Nacre runtime.
//
// This is a **types-only** package with no runtime code: the runtime injects Nacre's APIs into
// globalThis, and this package only declares them so the editor knows what exists.
//
// This default entry is for iOS: the shared upper layer (nacre.d.ts) plus iOS (ios.d.ts). Android
// has its own entry, @nacrejs/types/android (android.d.ts). A project is for one platform, so it
// brings in one entry; the two cannot be used together, since both declare the same globals
// (Application, FileSystem…) with each platform's own shape.

/// <reference path="./nacre.d.ts" />
/// <reference path="./ios.d.ts" />
