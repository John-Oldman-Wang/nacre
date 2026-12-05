// The JS half of @nacrejs/example-module.
//
// This is **ordinary npm package code**: the bundler bundles it together with the app's code. It is
// not part of the runtime's built-in scripts and cannot reach anything internal to the runtime; it
// only uses the public application.nativeModules. Third-party native modules follow this shape: the
// native half registers a name, and the JS half gets the module by that name and wraps it in
// whatever shape it wants to give its users.

/**
 * The name the native half registers (see ios/Capabilities/ExampleModule/ExampleModule.swift and
 * android/example-module/)
 */
export const moduleName = 'example';

// Get it fresh each time: application.nativeModules.get returns the same object for the same name,
// so no need to store it
const native = () => application.nativeModules.get(moduleName);

/**
 * Compute SHA-256. A synchronous method: the native side computes and returns on the spot.
 * @param {ArrayBuffer | ArrayBufferView} data
 * @returns {ArrayBuffer}
 */
export function sha256(data) {
  return /** @type {ArrayBuffer} */ (native().call('sha256', data));
}

/**
 * Hand the same value back after a while. An asynchronous method: the native side waits on a
 * background thread and resolves when done.
 * @param {NativeModuleArgument} value
 * @param {number} delayMs
 */
export function echoLater(value, delayMs) {
  return native().callAsync('echoLater', value, delayMs);
}

/**
 * Listen to the tick event. Returns a function; call it to stop listening.
 * @param {(detail: unknown) => void} listener
 */
export function onTick(listener) {
  const module = native();
  const handler = (/** @type {{ detail: unknown }} */ event) => listener(event.detail);
  module.addEventListener('tick', handler);
  return () => module.removeEventListener('tick', handler);
}
