// Part of the acceptance tests, not bundled: android/scripts/run-device.sh uses it as the host
// shell's main.js at the end, to check that "if the App is updated while it was opened by a link,
// opening it again must not deliver that link again". The acceptance main.js runs the whole suite
// on every launch, so this separate one only logs openurl.
application.addEventListener('openurl', (e) => {
  console.log('[relaunch] openurl ' + /** @type {OpenURLEvent} */ (e).url);
});
console.log('[relaunch] started');
