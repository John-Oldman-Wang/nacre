// application: the upper-layer object for the app layer (defined by Nacre itself, not an Android
// class).
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx.
//
// For now its only member is activity: the app's one and only activity, created by the system and
// handed to the runtime by the host shell. Lifecycle, the back key and so on will be added later.
(function (ctx) {
  'use strict';

  const { EventTarget, nativeClassObject, own } = ctx;

  const kToken = Symbol('application');

  class Application extends EventTarget {
    constructor(token) {
      if (token !== kToken) throw new TypeError('Illegal constructor: Application is a singleton; use application');
      super();
    }

    // The app's one and only activity. application is global, so the activity and the whole UI tree
    // it holds stay alive
    get activity() {
      return own(this, 'activity', nativeClassObject('@application', 'activity'));
    }
  }

  const application = new Application(kToken);
  Object.assign(ctx, { Application, application });
})
