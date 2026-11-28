// Puts application on globalThis, then removes the native entry point from the global scope.
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
//
// It lives among iOS's own parts because application is an iOS upper-layer object. The file name
// sorts after 25-crypto, so it runs right after that part. Event and EventTarget are installed by
// core's 00-core.js itself
(function (ctx) {
  'use strict';

  const {
    Application,
    application,
    define,
  } = ctx;

  define(globalThis, 'Application', Application);
  define(globalThis, 'application', application);

  // Every built-in script already has the native entry point (00-core put it into ctx), so remove
  // it from the global scope where app code can't reach it
  delete globalThis.__nacre_native;
})
