// Network status: application.network.

/** The event object for each event name on the network status. */
interface NetworkEventMap {
  'change': Event;
}

/**
 * Network status. Cannot be created with `new`; get it from `application.network`, which is the
 * same object every time.
 * Dispatches `change` when any of the three properties changes (dispatched on the next turn, not
 * cancelable).
 */
declare class Network extends EventTarget {
  private constructor();
  /** Whether connected: the system has a usable network path. */
  readonly isConnected: boolean;
  /** What kind of network is in use. `'none'` when disconnected. */
  readonly type: 'wifi' | 'cellular' | 'wired' | 'other' | 'none';
  /** Metered: cellular data, Personal Hotspot. */
  readonly isExpensive: boolean;
  addEventListener<K extends keyof NetworkEventMap>(
    type: K,
    callback: ((event: NetworkEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof NetworkEventMap>(
    type: K,
    callback: ((event: NetworkEventMap[K]) => void) | null,
  ): void;
}

interface Application {
  /** Network status. */
  readonly network: Network;
}
