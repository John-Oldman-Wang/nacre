// Type definitions for @nacrejs/example-module.
//
// NativeModuleValue and NativeModuleArgument used here are global types declared by @nacrejs/types.
// This file does not reference it itself: an entry file using Nacre already references
// @nacrejs/types (see the same note in index.d.ts of @nacrejs/keychain).

/** The name the native half registers; `application.nativeModules.get(moduleName)` returns it. */
export declare const moduleName: 'example';

/** Values native can hand back unchanged. */
export type EchoValue = NativeModuleArgument;

/** Compute SHA-256; returns 32 bytes. */
export declare function sha256(data: ArrayBuffer | ArrayBufferView): ArrayBuffer;

/**
 * Hand the same value back after `delayMs` milliseconds. The native side waits on a background
 * thread.
 */
export declare function echoLater(value: EchoValue, delayMs: number): Promise<NativeModuleValue>;

/**
 * Listen to the `tick` event; the callback receives the data native sent. Returns a function; call
 * it to stop listening.
 */
export declare function onTick(listener: (detail: NativeModuleValue) => void): () => void;
