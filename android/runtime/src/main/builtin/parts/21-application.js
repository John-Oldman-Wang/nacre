// application: the upper-layer object for the app layer (defined by Nacre itself, not an
// Android class).
//
// This is one part of the built-in scripts: the whole file is a single function expression; the
// runtime compiles and runs the parts in file name order, and calls each resulting function once
// with the shared ctx.
//
// The runtime lives and dies with the app's process, while activities come and go: the runtime is
// created at process start and runs main.js; activities are created by the system, which dispatches
// activitycreate synchronously once one is created (after onCreate, before the first frame) and
// activitydestroy synchronously when it is destroyed (inside onDestroy); JS gets them from the
// events. Only activities extending NacreActivity are handed to JS. application.activities is the
// activities that exist now, possibly none. Lifecycle, the back key and so on are in 33-app.js.
(function (ctx) {
  'use strict';

  const {
    Activity, ErrorEvent, Event, EventTarget, PromiseRejectionEvent, dispatchEventOn, native, pageOf,
    releaseActivity,
  } = ctx;

  const kToken = Symbol('application');

  // The activities that exist now: a frozen array, replaced with a new one when it changes
  let activities = Object.freeze([]);

  class Application extends EventTarget {
    constructor(token) {
      if (token !== kToken) throw new TypeError('Illegal constructor: Application is a singleton; use application');
      super();
    }

    // The activities that exist now. application is global, so the activities and their content
    // stay alive
    get activities() {
      return activities;
    }
  }

  const application = new Application(kToken);

  // The event class for activitycreate and activitydestroy: carries which activity, required
  const ActivityEvent = ctx.defineEventClass('ActivityEvent', Event, { activity: ['any', null] }, {
    check(o) {
      if (!(o.activity instanceof Activity)) {
        throw new TypeError("Failed to construct 'ActivityEvent': init.activity must be an Activity, got " +
                            ctx.describeValue(o.activity));
      }
    },
  });

  // The runtime's entry point for dispatching app-level events. The return value tells the engine
  // whether anyone called preventDefault (false means someone did)
  native.setEventSink(function (type, payload) {
    if (type === 'activitycreate') {
      // Register the activity first, then dispatch: in listeners activities already includes it
      const activity = payload.activity;
      pageOf(activity);
      activities = Object.freeze([...activities, activity]);
      dispatchEventOn(application, new ActivityEvent(type, { activity }));
      return true;
    }
    if (type === 'activitydestroy') {
      // Dispatch first, then remove: listeners can still use the activity and its content. After
      // dispatching, the content becomes free again
      const activity = payload.activity;
      dispatchEventOn(application, new ActivityEvent(type, { activity }));
      releaseActivity(activity);
      activities = Object.freeze(activities.filter((a) => a !== activity));
      return true;
    }
    // Uncaught exceptions and unhandled rejections: the engine hands them over synchronously on the
    // JS thread, and they are dispatched, as on the Web, as cancelable ErrorEvent /
    // PromiseRejectionEvent. If preventDefault() is called the engine does not print its default
    // log line. Same as the iOS file of the same name
    if (type === 'error') {
      return dispatchEventOn(application, new ErrorEvent(type, Object.assign({ cancelable: true }, payload)));
    }
    if (type === 'unhandledrejection') {
      return dispatchEventOn(application,
        new PromiseRejectionEvent(type, Object.assign({ cancelable: true }, payload)));
    }
    // A rejection already reported got a handler later: fired by the engine in a queued task, not
    // cancelable, as on the Web
    if (type === 'rejectionhandled') {
      return dispatchEventOn(application, new PromiseRejectionEvent(type, payload));
    }
    return true;
  });

  Object.assign(ctx, { Application, application });
})
