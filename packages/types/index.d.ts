// @nacrejs/types: type definitions for the Nacre runtime.
//
// This is a **types-only** package with no runtime code: the runtime injects Nacre's APIs into
// globalThis, and this package only declares them so the editor knows what exists.
//
// Only iOS has types so far, so this entry references both files. Android's types will get their
// own entry (@nacrejs/types/android) rather than join this one.

/// <reference path="./nacre.d.ts" />
/// <reference path="./ios.d.ts" />
