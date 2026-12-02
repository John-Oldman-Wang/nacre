#!/usr/bin/env node
// @nacrejs/cli: generate the native project (ios/ or android/) of a Nacre project.
//
//   nacre generate <project dir> [options]
//
//     --runtime=framework   reference the prebuilt runtime (the default, what users do)
//     --runtime=source      reference the runtime's source project as a subproject (for our own
//                           development; one changed line of C++ takes effect on rebuild)
//     --runtime-path=<dir>  where the runtime source is in source mode; defaults to that platform's
//                           directory in the repository
//
// **One platform per project**: platform in nacre.config.json, "ios" or "android", decides which
// one is generated. Platform settings are written directly at the top level; the old wrapper layer
// "ios": { … } is gone, and the old form is not kept.
//
// **This package contains only the command, nothing that goes into the project.** The runtime, the
// host shell and the manifest are in the platform package the project installs itself (found the
// Node way, walking up from the project directory to node_modules/@nacrejs/<platform>), and the
// command looks there. That way the command belongs to no platform, and each platform's files
// travel with the platform package, at the same version as the runtime. Each platform's generation
// lives in its own file under lib/.
'use strict';

const fs = require('fs');
const path = require('path');
const { fail, isPlainObject, checkOtherPlatformKeys, checkOtherPlatformFiles } = require('../lib/common.js');

const PLATFORMS = ['ios', 'android'];

// Read nacre.config.json and check platform. **Before touching any file**: if the platform is
// wrong, nothing after matters
function readConfig(projectDir) {
  const configPath = path.join(projectDir, 'nacre.config.json');
  if (!fs.existsSync(configPath)) fail('cannot find ' + configPath);
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  if (!isPlainObject(config)) fail('nacre.config.json must be an object');
  // Old form: platform settings wrapped in "ios". Explain how to fix it, naming the keys to move
  const nested = isPlainObject(config.ios) ? Object.keys(config.ios) : [];
  const moveKeys = 'move the keys inside "ios"' + (nested.length > 0 ? ' (' + nested.join(', ') + ')' : '') +
                   ' to the top level';
  if (config.platform === undefined) {
    fail('nacre.config.json needs "platform": "ios" or "android"; a project targets one platform' +
         (config.ios !== undefined ? '. The "ios" section is gone: add "platform": "ios" and ' + moveKeys : ''));
  }
  if (!PLATFORMS.includes(config.platform)) {
    fail('"platform" in nacre.config.json must be "ios" or "android"; got ' + JSON.stringify(config.platform));
  }
  if (config.ios !== undefined) {
    fail('"ios" in nacre.config.json is no longer a section: ' + moveKeys + ', next to "platform"');
  }
  checkOtherPlatformKeys(config);
  checkOtherPlatformFiles(projectDir, config);
  return config;
}

function main(argv) {
  const [command, target, ...rest] = argv;
  if (command !== 'generate' || !target) {
    console.error('Usage: nacre generate <project-dir> [--runtime=framework|source] [--runtime-path=<dir>]');
    process.exit(1);
  }
  const options = { runtime: 'framework', runtimePath: null };
  for (const arg of rest) {
    const [key, value] = arg.split('=');
    if (key === '--runtime') options.runtime = value;
    else if (key === '--runtime-path') options.runtimePath = value;
    else fail('unknown option ' + arg);
  }
  if (options.runtime !== 'framework' && options.runtime !== 'source') {
    fail('--runtime must be "framework" or "source"');
  }
  const projectDir = path.resolve(target);
  const config = readConfig(projectDir);
  require('../lib/' + config.platform + '.js').generate(projectDir, config, options);
}

main(process.argv.slice(2));
