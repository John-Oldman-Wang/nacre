// Toast: a short line of text the system shows on top of every App for a few seconds.

/** How long a toast stays on screen: `'short'` (about 2 seconds) or `'long'` (about 3.5 seconds). */
type ToastDuration = 'short' | 'long';

/** The options of `new Toast()`; each is also a property of the same name. */
interface ToastOptions {
  /** Required. The text to show. Converted with `String()`; `null` gives `''`. */
  text: string;
  /** Defaults to `'short'`. */
  duration?: ToastDuration;
}

interface ToastEventMap {
  /** The toast appeared on screen. Dispatched on the next turn; not cancelable. */
  'show': Event;
  /**
   * The toast went away: its time was up, or `cancel()` closed it. Dispatched on the next turn; not
   * cancelable. A toast taken out of the queue before it showed, or one the system refused, gets
   * neither `show` nor `close`.
   */
  'close': Event;
}

/**
 * A short line of text the system shows on top of every App for a few seconds, then takes away by
 * itself. The system shows one toast at a time and queues the rest; the App's own context is used,
 * no activity is needed. From `show()` until `close` the runtime keeps the toast, so it still gets
 * its events when JS keeps no reference to it.
 *
 * ```js
 * const saved = new Toast({ text: 'Saved' });
 * saved.addEventListener('close', () => { console.log('gone'); });
 * saved.show();
 * ```
 */
declare class Toast extends EventTarget {
  constructor(options: ToastOptions);
  /**
   * The text to show. Reads back as written; handed to the system at `show()`, so changing it while
   * the toast shows does not change the one showing.
   */
  text: string;
  /**
   * How long it stays on screen. Defaults to `'short'`. Handed to the system at `show()`. A
   * misspelled name logs a warning and leaves the value unchanged.
   */
  duration: ToastDuration;
  /**
   * Puts the toast in the system's queue; it shows when the toasts before it are done. Calling it
   * while the toast is waiting or showing does not show it twice.
   */
  show(): void;
  /**
   * Closes the toast if it is showing (`close` follows), or takes it out of the queue if it is still
   * waiting (no events). Does nothing before `show()`.
   */
  cancel(): void;

  addEventListener<K extends keyof ToastEventMap>(
    type: K,
    callback: ((event: ToastEventMap[K]) => void) | null,
    options?: AddEventListenerOptions,
  ): void;
  addEventListener(type: string, callback: EventListener | null, options?: AddEventListenerOptions): void;
  removeEventListener<K extends keyof ToastEventMap>(
    type: K,
    callback: ((event: ToastEventMap[K]) => void) | null,
  ): void;
  removeEventListener(type: string, callback: EventListener | null): void;
}
