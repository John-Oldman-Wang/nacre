// uname(): Darwin's C function that reads the kernel and hardware identifiers. The native side is
// in NacreUname.mm.
//
// The first C function across the bridge: installed on the global object under its C name. In C the
// result is filled into a struct utsname the caller provides; here it is the return value: every
// call gives a new plain object, with fields in the order of the C struct.
// Extra arguments are ignored. It is defined with method shorthand, so it isn't a constructor, and
// new uname() throws TypeError.
//
// This is one part of the built-in script: the whole file is a single function expression that the
// runtime runs in file-name order, calling it once with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    define,
    nativeClassCallValue,
  } = ctx;

  const functions = {
    uname() {
      const info = nativeClassCallValue('Darwin', 'uname', []);
      return {
        sysname: info.sysname,
        nodename: info.nodename,
        release: info.release,
        version: info.version,
        machine: info.machine,
      };
    },
  };

  define(globalThis, 'uname', functions.uname);
})
