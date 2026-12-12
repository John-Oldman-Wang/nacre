// RecyclerView custom ItemAnimator (RecyclerViewItemAnimator): JS-driven add / remove / move /
// change animations using view.animate() (returning a Promise) or finish(), with AbortSignal
// cancellation and endAnimation / endAnimations support.
//
// Loaded after 40-list.js; shares the RecyclerView.itemAnimator slot alongside DefaultItemAnimator.
(function (ctx) {
  'use strict';

  const {
    addEventListenerOn,
    attachedNative,
    define,
    describeValue,
    kSubscribe,
    kView,
    listAnimatorConfigs,
    listAnimatorUsers,
    listIdOf,
    listRecordOf,
    native,
    nativeCall,
  } = ctx;
  const { AbortController, RecyclerView, View } = globalThis;

  const ANIMATE = '@itemanimate';
  const isView = (v) => v instanceof View && v[kView] !== undefined;

  function requireArgs(args, count, what) {
    if (args.length < count) {
      throw new TypeError("Failed to execute '" + what + "': " + count + ' argument' +
                          (count > 1 ? 's' : '') + ' required, but only ' + args.length + ' present.');
    }
  }

  function toNumber(v, what) {
    const n = Number(v);
    if (!Number.isFinite(n)) throw new TypeError(what + ': expected a finite number, got ' + describeValue(v));
    return n;
  }

  function nonNegative(v, what) {
    const n = toNumber(v, what);
    if (n < 0) throw new RangeError(what + ': expected a number not less than 0, got ' + n);
    return n;
  }

  function toOptions(v, what) {
    if (v == null) return {};
    if (typeof v !== 'object' && typeof v !== 'function') {
      throw new TypeError(what + ': the options are not an object');
    }
    return v;
  }

  function toHandler(v, what) {
    if (v == null) return null;
    if (typeof v !== 'function') {
      throw new TypeError(what + ': expected a function or null, got ' + describeValue(v));
    }
    return v;
  }

  // ---- RecyclerViewItemAnimator ----

  const customHandlers = new WeakMap(); // animator -> { add, remove, move, change }
  let customToken = 0;

  function customConfig(a, what) {
    if (a == null || !customHandlers.has(a)) throw new TypeError(what + ': Illegal invocation');
    return listAnimatorConfigs.get(a);
  }

  function syncAnimator(animator) {
    const payload = Object.assign({}, listAnimatorConfigs.get(animator));
    for (const list of listAnimatorUsers.get(animator)) {
      const standIn = attachedNative(list);
      if (standIn !== null && list.itemAnimator === animator) {
        nativeCall(standIn, '@itemAnimator', [payload]);
      }
    }
  }

  // Per list: animId -> { controller, finish }
  const activeAnimations = new WeakMap();

  function activeMapOf(list) {
    let map = activeAnimations.get(list);
    if (map === undefined) {
      map = new Map();
      activeAnimations.set(list, map);
    }
    return map;
  }

  function onItemAnimate(e) {
    const list = this;
    const d = e.detail;
    const map = activeMapOf(list);

    if (d.phase === 'cancel') {
      const entry = map.get(d.animId);
      if (entry === undefined) return;
      map.delete(d.animId);
      entry.controller.abort();
      return;
    }

    if (d.phase !== 'start') return;
    const animator = list.itemAnimator;
    const handlers = animator == null ? undefined : customHandlers.get(animator);
    const handler = handlers === undefined ? null : handlers[d.kind];
    const standIn = attachedNative(list);
    if (typeof handler !== 'function' || standIn === null) {
      if (standIn !== null) nativeCall(standIn, '@animatorFinish', [d.animId]);
      return;
    }

    const controller = new AbortController();
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      map.delete(d.animId);
      if (attachedNative(list) === standIn) {
        nativeCall(standIn, '@animatorFinish', [d.animId]);
      }
    };
    map.set(d.animId, { controller, finish });

    const holders = listRecordOf(list).holders;
    const id = d.id === null ? null : listIdOf(d.id);
    let context;
    if (d.kind === 'change') {
      const oldView = d.oldHolder == null ? null : (holders.get(d.oldHolder) ?? null);
      const newView = d.newHolder == null ? null : (holders.get(d.newHolder) ?? null);
      context = {
        oldView,
        newView,
        id,
        oldViewType: d.oldViewType,
        newViewType: d.newViewType,
        fromX: d.fromX,
        fromY: d.fromY,
        toX: d.toX,
        toY: d.toY,
        deltaX: d.deltaX,
        deltaY: d.deltaY,
        duration: d.duration,
        signal: controller.signal,
        finish,
      };
    } else if (d.kind === 'move') {
      context = {
        view: holders.get(d.holder) ?? null,
        id,
        viewType: d.viewType,
        fromX: d.fromX,
        fromY: d.fromY,
        toX: d.toX,
        toY: d.toY,
        deltaX: d.deltaX,
        deltaY: d.deltaY,
        duration: d.duration,
        signal: controller.signal,
        finish,
      };
    } else {
      context = {
        view: holders.get(d.holder) ?? null,
        id,
        viewType: d.viewType,
        duration: d.duration,
        signal: controller.signal,
        finish,
      };
    }

    let result;
    try {
      result = handler.call(animator, context);
    } catch (err) {
      finish();
      native.reportError(err);
      return;
    }

    if (result != null && typeof result.then === 'function') {
      result.then(finish, (err) => {
        finish();
        native.reportError(err);
      });
    }
  }

  const watchedLists = new WeakSet();
  function ensureAnimateListener(list) {
    if (watchedLists.has(list)) return;
    watchedLists.add(list);
    addEventListenerOn(list, ANIMATE, onItemAnimate);
  }

  // Chain RecyclerView[kSubscribe] so @itemanimate does not try to subscribe natively
  const rvProto = RecyclerView.prototype;
  const rvSubscribe = rvProto[kSubscribe];
  Object.defineProperty(rvProto, kSubscribe, {
    value(type, on) {
      if (type === ANIMATE) return;
      rvSubscribe.call(this, type, on);
    },
    writable: true,
    enumerable: false,
    configurable: true,
  });

  // Ensure the @itemanimate listener is attached when a RecyclerViewItemAnimator is assigned
  const itemAnimatorDesc = Object.getOwnPropertyDescriptor(rvProto, 'itemAnimator');
  Object.defineProperty(rvProto, 'itemAnimator', {
    get: itemAnimatorDesc.get,
    set(v) {
      if (v != null && customHandlers.has(v)) ensureAnimateListener(this);
      itemAnimatorDesc.set.call(this, v);
    },
    enumerable: false,
    configurable: true,
  });

  class RecyclerViewItemAnimator {
    constructor(options) {
      const what = new.target === RecyclerViewItemAnimator ? 'RecyclerViewItemAnimator' : new.target.name;
      const o = toOptions(options, what);
      const add = toHandler(o.add, what + ': add');
      const remove = toHandler(o.remove, what + ': remove');
      const move = toHandler(o.move, what + ': move');
      const change = toHandler(o.change, what + ': change');

      const config = {
        kind: 'custom',
        token: ++customToken,
        addDuration: o.addDuration === undefined ? 120 : nonNegative(o.addDuration, what + ': addDuration'),
        removeDuration: o.removeDuration === undefined ? 120 : nonNegative(o.removeDuration, what + ': removeDuration'),
        moveDuration: o.moveDuration === undefined ? 250 : nonNegative(o.moveDuration, what + ': moveDuration'),
        changeDuration: o.changeDuration === undefined ? 250 : nonNegative(o.changeDuration, what + ': changeDuration'),
        supportsChangeAnimations: o.supportsChangeAnimations === undefined ? true : Boolean(o.supportsChangeAnimations),
        hasAdd: add !== null,
        hasRemove: remove !== null,
        hasMove: move !== null,
        hasChange: change !== null,
      };
      listAnimatorConfigs.set(this, config);
      listAnimatorUsers.set(this, new Set());
      customHandlers.set(this, { add, remove, move, change });
    }

    get isRunning() {
      customConfig(this, 'isRunning');
      for (const list of listAnimatorUsers.get(this)) {
        const standIn = attachedNative(list);
        if (standIn !== null && list.itemAnimator === this && nativeCall(standIn, '@animatorIsRunning', []) === true) {
          return true;
        }
      }
      return false;
    }

    endAnimation(view) {
      customConfig(this, 'endAnimation');
      requireArgs(arguments, 1, 'endAnimation');
      if (!isView(view)) {
        throw new TypeError("Failed to execute 'endAnimation' on 'RecyclerViewItemAnimator': " +
                            "parameter 1 is not of type 'View'.");
      }
      const viewStandIn = attachedNative(view);
      if (viewStandIn === null) return;
      const parent = view.parent;
      if (parent === null || !listAnimatorUsers.get(this).has(parent) || parent.itemAnimator !== this) return;
      const listStandIn = attachedNative(parent);
      if (listStandIn !== null) nativeCall(listStandIn, '@animatorEnd', [viewStandIn]);
    }

    endAnimations() {
      customConfig(this, 'endAnimations');
      for (const list of listAnimatorUsers.get(this)) {
        const standIn = attachedNative(list);
        if (standIn !== null && list.itemAnimator === this) {
          nativeCall(standIn, '@animatorEndAll', []);
        }
      }
    }
  }

  for (const name of ['addDuration', 'removeDuration', 'moveDuration', 'changeDuration']) {
    Object.defineProperty(RecyclerViewItemAnimator.prototype, name, {
      get() { return customConfig(this, name)[name]; },
      set(v) {
        const c = customConfig(this, name);
        c[name] = nonNegative(v, name);
        syncAnimator(this);
      },
      enumerable: true,
      configurable: true,
    });
  }

  Object.defineProperty(RecyclerViewItemAnimator.prototype, 'supportsChangeAnimations', {
    get() { return customConfig(this, 'supportsChangeAnimations').supportsChangeAnimations; },
    set(v) {
      const c = customConfig(this, 'supportsChangeAnimations');
      c.supportsChangeAnimations = Boolean(v);
      syncAnimator(this);
    },
    enumerable: true,
    configurable: true,
  });

  const handlerFlags = { add: 'hasAdd', remove: 'hasRemove', move: 'hasMove', change: 'hasChange' };
  for (const name of ['add', 'remove', 'move', 'change']) {
    Object.defineProperty(RecyclerViewItemAnimator.prototype, name, {
      get() {
        customConfig(this, name);
        return customHandlers.get(this)[name];
      },
      set(v) {
        const c = customConfig(this, name);
        const fn = toHandler(v, name);
        customHandlers.get(this)[name] = fn;
        c[handlerFlags[name]] = fn !== null;
        syncAnimator(this);
      },
      enumerable: true,
      configurable: true,
    });
  }

  define(globalThis, 'RecyclerViewItemAnimator', RecyclerViewItemAnimator);
})
