// Puts the runtime's public names on globalThis: the event classes and application.
//
// This is one part of the built-in script: the whole file is one function expression; the runtime
// compiles and runs the parts in file-name order and calls each function once with the shared ctx.
//
// These lines are iOS's own (Event and EventTarget are in 00-core, together with the wrapper
// mechanism; application is iOS's upper-layer object), while crypto is shared by both platforms, so
// they live here rather than at the end of 25-crypto.js. The file name sorts after 25-crypto, so
// they run right after it
(function (ctx) {
  'use strict';

  const {
    Application,
    ErrorEvent,
    Event,
    EventTarget,
    PromiseRejectionEvent,
    application,
    define,
  } = ctx;

  define(globalThis, 'Event', Event);
  define(globalThis, 'ErrorEvent', ErrorEvent);
  define(globalThis, 'PromiseRejectionEvent', PromiseRejectionEvent);
  define(globalThis, 'EventTarget', EventTarget);
  define(globalThis, 'Application', Application);
  define(globalThis, 'application', application);

  // All built-in scripts have the native entry points by now (00-core put them in ctx); remove them
  // from the global object so app code cannot reach them
  delete globalThis.__nacre_native;
})
