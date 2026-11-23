// Puts the runtime's public names on globalThis: Event and EventTarget.
//
// This is one part of the built-in script: the whole file is one function expression; the runtime
// compiles and runs the parts in file-name order and calls each function once with the shared ctx.
// The iOS file of the same name also puts application there; Android has no upper-layer object yet.
(function (ctx) {
  'use strict';

  const { Event, EventTarget, define } = ctx;

  define(globalThis, 'Event', Event);
  define(globalThis, 'EventTarget', EventTarget);

  // All built-in scripts have the native entry points by now (00-core put them in ctx); remove them
  // from the global object so app code cannot reach them
  delete globalThis.__nacre_native;
})
