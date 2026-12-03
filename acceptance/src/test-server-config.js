// Where the local test server for acceptance is. The server itself is scripts/test-server.mjs (run
// by Node); the acceptance steps (JS bundled into the app) and the server both take the port from
// here, so this file may only contain constants: both sides must be able to load it.
//
// The port is a fixed, uncommon value: the acceptance app has nowhere to read environment
// variables, so it has to be hard-coded. It is outside the range the system assigns at random
// (49152 and up on macOS).
export const TEST_SERVER_PORT = 47831;

// The simulator shares the network with the Mac, so 127.0.0.1 in the app is the Mac running the
// server. A real Android device uses adb reverse to forward the same address on the phone to the
// Mac, so it is the same server.
//
// On a real iPhone 127.0.0.1 points to the phone itself. When the iPhone and the Mac are on the
// same LAN, the runner (scripts/verify.mjs --device) starts the server on all addresses and writes
// the Mac's LAN address into the build (esbuild's --define replaces
// globalThis.__NACRE_TEST_SERVER_ORIGIN__ with a string). When this file is loaded in Node it does
// not exist, so it is 127.0.0.1. When the connection fails, acceptance steps skip as "server not
// running", as before
const injected = /** @type {any} */ (globalThis).__NACRE_TEST_SERVER_ORIGIN__;
export const TEST_SERVER_ORIGIN = typeof injected === 'string' ? injected : 'http://127.0.0.1:' + TEST_SERVER_PORT;
