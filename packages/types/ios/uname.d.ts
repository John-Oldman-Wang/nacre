// uname(): Darwin's C function that reads kernel and hardware identifiers.

/**
 * The return value of `uname()`. Fields and their order follow C's `struct utsname`; each call
 * returns a new one.
 */
interface utsname {
  /** The kernel's name. `'Darwin'` on iPhone. */
  sysname: string;
  /** The host name. */
  nodename: string;
  /** The kernel's version number, as dot-separated numbers. */
  release: string;
  /** The kernel's full version description, starting with `'Darwin Kernel Version '`. */
  version: string;
  /** The hardware model identifier, such as `'iPhone14,7'` on iPhone 14. */
  machine: string;
}

/**
 * Reads kernel and hardware identifiers. Corresponds to C's `uname(struct utsname *)`: the struct
 * that C fills in through the argument is the return value here. Not a constructor;
 * `new uname()` throws `TypeError`.
 */
declare function uname(): utsname;
