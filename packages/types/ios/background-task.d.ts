// Background tasks: ask the system for extra time after moving to the background, to finish the
// work at hand.

/** Options for `runBackgroundTask`. */
interface RunBackgroundTaskOptions {
  /** The task's name, visible in the system log when debugging. */
  name?: string;
}

interface Application {
  /**
   * Runs `work`; meanwhile the app is not suspended right away when it moves to the background:
   * the system gives it extra time (about 30 seconds, decided by the system). The task ends when
   * the Promise returned by `work` settles.
   *
   * When the system's time is nearly up, the `signal` passed to `work` is aborted (its `reason`
   * is an error named `'TimeoutError'`) and the runtime ends the task on the spot without waiting
   * for `work` any longer. When the system gives no time at all from the start (the app is
   * already about to be suspended), `work` still runs, with `signal` aborted from the start.
   *
   * Returns the result of `work`. If `work` throws or rejects, the returned Promise rejects with
   * the same error. Rejects with `TypeError` when `work` is not a function.
   */
  runBackgroundTask<T>(
    work: (signal: AbortSignal) => T | PromiseLike<T>,
    options?: RunBackgroundTaskOptions | null,
  ): Promise<T>;
  /**
   * How many seconds the app can still run in the background. `Infinity` while in the foreground.
   */
  readonly backgroundTimeRemaining: number;
}
