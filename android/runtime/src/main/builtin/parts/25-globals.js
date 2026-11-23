// Put the runtime's public names on globalThis: Event, EventTarget and application.
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx. Same as the iOS file of the same name.
(function (ctx) {
  'use strict';

  const { Application, Event, EventTarget, application, define } = ctx;

  define(globalThis, 'Event', Event);
  define(globalThis, 'EventTarget', EventTarget);
  define(globalThis, 'Application', Application);
  define(globalThis, 'application', application);

  // All built-in scripts have the native entry points by now (00-core put them in ctx); remove them
  // from the global object so app code cannot reach them
  delete globalThis.__nacre_native;
})
