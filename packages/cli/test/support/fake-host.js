// Loaded with node -r before the command, to make it believe it runs on another machine:
//   NACRE_FAKE_PLATFORM  process.platform (darwin, linux)
//   NACRE_FAKE_ARCH      process.arch (arm64, x64)
//   NACRE_FAKE_NODE      process.versions.node
// Only for tests: the command itself reads the real values.
'use strict';

const { NACRE_FAKE_PLATFORM, NACRE_FAKE_ARCH, NACRE_FAKE_NODE } = process.env;
if (NACRE_FAKE_PLATFORM) Object.defineProperty(process, 'platform', { value: NACRE_FAKE_PLATFORM });
if (NACRE_FAKE_ARCH) Object.defineProperty(process, 'arch', { value: NACRE_FAKE_ARCH });
if (NACRE_FAKE_NODE) Object.defineProperty(process.versions, 'node', { value: NACRE_FAKE_NODE });
