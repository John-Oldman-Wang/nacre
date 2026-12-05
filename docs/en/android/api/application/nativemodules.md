---
type: reference
---

# `Application`: `nativeModules` property

The read-only **`nativeModules`** property gives the native modules registered in this app. A native module is a piece of code written in Kotlin that is registered into the app by name and provides a set of methods and events; it comes in with an npm package or with the app's own native code.

## Value

`NativeModules`. For how to use it, see [Native modules](../../../api/native-modules.md).

- Readable: yes.
- Writable: no. Assigning to it throws `TypeError`.
- You read the same object every time. When there is no module at all, its `names` is an empty array.
- Native modules are created when JS first reads `application.nativeModules`, not when the app starts. To create the modules only after something has happened (for example, the user has accepted the privacy agreement), read it only after that.

## Examples

The following uses the example module `@nacrejs/example-module` (its registered name is `example`).

```js
const modules = application.nativeModules;
if (modules.has('example')) {
  const example = modules.get('example');
  console.log(example.call('add', 1, 2));
} else {
  console.log('The example module isn\'t installed');
}
```

**Result**: A project that has `@nacrejs/example-module` installed prints `3`, and one that doesn't prints `The example module isn't installed`.

## Corresponding Android API

There is no corresponding system API. For how to write a native module on the Kotlin side, see the guide [Write your own native module](../../guides/native-modules.md).

## See also

- [Native modules](../../../api/native-modules.md): how to use `NativeModules` and `NativeModule`
- [Write your own native module](../../guides/native-modules.md)
- [Call native modules from JS](../../../guides/call-native-modules.md)
