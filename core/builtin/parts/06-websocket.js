// WebSocket
//
// This is one part of the built-in script: the whole file is one function expression; the runtime
// compiles and runs the parts in file-name order and calls each function once with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    EventTarget,
    constructNative,
    defineNativeClass,
    kSubscribe,
    nativeCall,
    nativeCallAsync,
    nativeGet,
    nativeSet,
    ownOne,
    requireNative,
    subscribeNative,
    toInteger,
    toTextOrNull,
  } = ctx;

  const WebSocketClass = defineNativeClass('WebSocket', class WebSocket extends EventTarget {
    constructor(url, options) {
      super();
      // Can be subclassed, as on the Web: upper-layer Web classes are not covered by the "native
      // classes are always final" rule. The native object is built as a WebSocket, not from
      // new.target (a subclass is not a registered native class, and building from it would build
      // nothing)
      constructNative(this, WebSocket, 'WebSocket', [String(url), options || {}]);
      // Until the connection is closed, the system's network session holds it and sends it
      // messages. It has no parent object, so application holds it; released after the close event
      // arrives (see the event funnel)
      ownOne(ctx.application, 'webSockets', this);
    }

    static get CONNECTING() { return 0; }
    static get OPEN() { return 1; }
    static get CLOSING() { return 2; }
    static get CLOSED() { return 3; }

    [kSubscribe](type, on) { subscribeNative(this, type, on); }

    /**
     * Sends one message: a string, Blob, ArrayBuffer or TypedArray.
     * The returned Promise resolves **once it has been sent**, without waiting for the peer to
     * acknowledge.
     *
     * The last two are wrapped into a Blob here first - the native side only accepts strings and
     * Blobs, and the Blob constructor already takes ArrayBuffer / TypedArray (bytes cross the
     * bridge separately, by index)
     */
    send(data) {
      const payload = (data instanceof ArrayBuffer || ArrayBuffer.isView(data))
        ? new Blob([data]) : data;
      return nativeCallAsync(this, 'send', [payload]);
    }
    /**
     * Protocol-level ping. Resolves when the pong comes back, rejects if the connection is dead -
     * the server application does not need to do anything, which is its advantage over an
     * application-level heartbeat
     */
    ping() { return nativeCallAsync(this, 'ping', []); }
    /** Close. Calling it while already closing or closed is a no-op, consistent with the Web */
    close(code, reason) {
      nativeCall(this, 'close', [code == null ? null : toInteger(code, 'code'),
                                 toTextOrNull(reason)]);
    }

    get url() { requireNative(this, 'url'); return nativeGet(this, 'url'); }
    /** 0 CONNECTING / 1 OPEN / 2 CLOSING / 3 CLOSED */
    get readyState() { requireNative(this, 'readyState'); return nativeGet(this, 'readyState'); }
    /** The subprotocol selected by the server. Empty string if none */
    get protocol() { requireNative(this, 'protocol'); return nativeGet(this, 'protocol'); }
    /** Maximum bytes per message. Receiving a larger one fails. **The Web does not have this** */
    get maximumMessageSize() {
      requireNative(this, 'maximumMessageSize');
      return nativeGet(this, 'maximumMessageSize');
    }
    set maximumMessageSize(value) {
      requireNative(this, 'maximumMessageSize');
      nativeSet(this, 'maximumMessageSize', toInteger(value, 'maximumMessageSize'));
    }
  });

  // ---------- Animation ----------
  //
  // Timing curves. Two sources: five built-in names, or a cubic Bezier with four control points.
  // No new - ObjC's initWithControlPoints takes four floats, and the construction channel
  // only passes object handles, not scalars.

  // What this part provides
  Object.assign(ctx, { WebSocketClass });
})
