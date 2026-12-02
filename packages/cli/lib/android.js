// Generate the Android project: when platform in nacre.config.json is "android", bin/nacre.js hands
// off here.
//
// The runtime, host shell and manifest are in the @nacrejs/android the project installs. Generating
// android/ is the next step of the delivery (the CLI's source mode) and is not done yet; for now
// this only checks whether that package is installed.
'use strict';

const { fail, loadPlatformPackage } = require('./common.js');

function generate(projectDir) {
  loadPlatformPackage(projectDir, 'android');
  fail('generating android/ is not supported by this @nacrejs/cli yet');
}

module.exports = { generate };
