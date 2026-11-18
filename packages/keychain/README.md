# `@nacrejs/keychain`

Nacre's Keychain capability: secure storage for tokens and passwords. **`application.keychain` exists only when this package is installed.**

It was the first capability split out of the core, so it is also the model for what a capability package looks like.

```
packages/keychain/
├─ index.d.ts                  types: the Keychain class, merged with the declaration of application.keychain
├─ nacre-ios.json              manifest: this is a capability package, and the name of its framework
└─ NacreKeychain.xcframework/  the prebuilt framework (a build product, not committed)
```

The source isn't here but in `ios/Capabilities/Keychain/`, the same relationship as between `ios/` and `packages/ios/`: `ios/` holds the source, `packages/` holds what ships.

## Usage

See the [API reference](../../docs/api/keychain.md). Install it, add one type reference line, and it's ready to use.

## When it isn't installed

| | |
| --- | --- |
| Generated project | `NacreKeychain.framework` isn't embedded, and the build product doesn't contain it |
| Runtime | `'keychain' in application` is `false`, and there is no global `Keychain` class |
| Type checking | `application.keychain` reports `Property 'keychain' does not exist on type 'Application'` |

All three agree. It deliberately isn't "the property exists and throws when read": that way the types would be green and it would only blow up at runtime.

## Why it doesn't reference `@nacrejs/types` itself

`NSObject` and `Application`, which `index.d.ts` uses, are global types declared by `@nacrejs/types`, but this file has **no** `/// <reference types="@nacrejs/types" />`. An entry file that uses Nacre already references it; writing the line here as well makes TypeScript look for `node_modules` upward from this file's **real path**, which fails when the package is linked in with `file:` or a workspace (in practice it reports `TS2688`). The relationship between the two packages is stated in `peerDependencies`.
