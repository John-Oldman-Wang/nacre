# core

Code shared by the runtimes of both platforms. iOS (`ios/`) and, later, Android (`android/`) both build it and ship it.

| Directory | What it is | Depends on |
| --- | --- | --- |
| `engine/` | The engine: the V8 wrapper, the event loop, timers, and algorithms such as `TextEncoder` | Only V8 and the C++ standard library |
| `builtin/parts/` | The Web-standard built-in scripts: `fetch`, `URL`, timers, `crypto`, `Intl`, `WebSocket`, `structuredClone`, `TextEncoder` | Native entry points and `ctx` provided by the platform; see [builtin/README.md](builtin/README.md) |

What is shared is the engine and the Web-standard implementations, **not a unified API**: each platform's native classes and its `application` layer follow that platform's own facts.

Rules:

- Code here knows nothing about any platform: it doesn't `#include` platform headers, and the built-in scripts don't mention platform class names. Anything platform-specific is handed in from the platform side (for example, the list of struct classes `structuredClone` recognizes is put into `ctx.platformCloneClasses` by the platform).
- A change here means running the full acceptance suite on both platforms.
