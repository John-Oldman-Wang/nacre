// Where the local test server for acceptance is. The server itself is scripts/test-server.mjs (run
// by Node); the acceptance steps (JS bundled into the app) and the server both take the port from
// here, so this file may only contain constants: both sides must be able to load it.
//
// The port is a fixed, uncommon value: the acceptance app has nowhere to read environment
// variables, so it has to be hard-coded. It is outside the range the system assigns at random
// (49152 and up on macOS).
export const TEST_SERVER_PORT = 47831;

// The simulator shares the network with the Mac, so 127.0.0.1 in the App is the Mac running the
// server.
// On a real device this address points to the phone itself and can't connect; the acceptance steps
// skip as "server not running".
export const TEST_SERVER_ORIGIN = 'http://127.0.0.1:' + TEST_SERVER_PORT;
