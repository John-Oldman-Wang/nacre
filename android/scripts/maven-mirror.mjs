// Copies a set of Maven coordinates as they are into a local Maven repository (maven/ of
// @nacrejs/android); used by build-maven.sh.
//
//   node android/scripts/maven-mirror.mjs <coordinate list file> <repository directory>
//
// The coordinate list is printed by Gradle (list-components.init.gradle.kts): the compile and
// runtime dependencies of the app module's Debug and Release in the generated project, one per line
// as "nacre-component group:name:version".
//
// Each coordinate is downloaded from Google's repository or Maven Central (Google's first, then
// Maven Central), and placed at the same location in the repository with the same file names:
//   - pom: always present
//   - .module (Gradle module metadata): included when present. Kotlin Multiplatform libraries
//     (OkHttp 5, Okio, coroutines) need it to find the Android variant
//   - the library itself: for those with a .module, the files it lists; otherwise according to the
//     pom's packaging
//   - when the pom names a parent pom, follow the parents all the way up (poms only): Gradle reads
//     them when resolving a pom, but they are not in the listed dependencies
// Every file is verified: the pom and .module against the .sha1 the repository provides, the files
// listed in .module against the sha256 it records, the rest against .sha1. On a mismatch it stops,
// leaving no half-built repository.
//
// Not copied from the local Gradle cache: the cache's directory layout is internal to Gradle and
// changes; the Maven repository layout is a public convention.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPOSITORIES = [
  'https://dl.google.com/dl/android/maven2/',
  'https://repo.maven.apache.org/maven2/',
];

// The two variants Java / Android projects need. Others (Kotlin Multiplatform common metadata, JS,
// native platforms, sources, docs) are not downloaded
const JVM_USAGES = ['java-api', 'java-runtime'];

/** Reads the coordinates Gradle printed: one per line, deduplicated and sorted */
export function parseCoordinates(text) {
  const seen = new Map();
  for (const line of text.split('\n')) {
    const match = /^nacre-component ([^:\s]+):([^:\s]+):([^:\s]+)$/.exec(line.trim());
    if (match) seen.set(match.slice(1).join(':'), { group: match[1], name: match[2], version: match[3] });
  }
  if (seen.size === 0) throw new Error('no components in the list: did the Gradle task run?');
  return [...seen.keys()].sort().map((key) => seen.get(key));
}

/**
 * The directory of a coordinate in the repository: androidx.core:core:1.13.0 ->
 * androidx/core/core/1.13.0
 */
export function coordinatePath({ group, name, version }) {
  return [...group.split('.'), name, version].join('/');
}

/**
 * The files to download according to a .module: those in the library's api and runtime variants,
 * each file counted once. Returns [{ url, sha256 }], with url relative to this coordinate's
 * directory
 */
export function filesFromModule(module) {
  const files = new Map();
  for (const variant of module.variants || []) {
    const attributes = variant.attributes || {};
    const category = attributes['org.gradle.category'];
    if (category !== undefined && category !== 'library') continue;
    if (!JVM_USAGES.includes(attributes['org.gradle.usage'])) continue;
    if (variant['available-at']) continue;
    for (const file of variant.files || []) {
      if (typeof file.sha256 !== 'string') {
        throw new Error('module ' + JSON.stringify(module.component) + ': ' + file.url + ' has no sha256');
      }
      files.set(file.url, { url: file.url, sha256: file.sha256 });
    }
  }
  return [...files.values()];
}

/**
 * Files to download for a coordinate that only has a pom: according to the project's own packaging
 * (jar if absent; bundle is an OSGi jar; pom means no file)
 */
export function filesFromPom(pom, { name, version }) {
  // Only the packaging at the project level counts, not those inside dependencies or plugins.
  // Remove those sections before searching
  const own = pom.replace(/<(dependencies|dependencyManagement|build|profiles|parent)>[\s\S]*?<\/\1>/g, '');
  const match = /<packaging>\s*([^<\s]+)\s*<\/packaging>/.exec(own);
  const packaging = match ? match[1] : 'jar';
  if (packaging === 'pom') return [];
  const ext = packaging === 'bundle' ? 'jar' : packaging;
  return [name + '-' + version + '.' + ext];
}

/** The coordinate of a pom's parent pom, or null if there is none */
export function parentOf(pom) {
  const match = /<parent>([\s\S]*?)<\/parent>/.exec(pom);
  if (match === null) return null;
  const field = (tag) => {
    const found = new RegExp('<' + tag + '>\\s*([^<\\s]+)\\s*</' + tag + '>').exec(match[1]);
    return found ? found[1] : null;
  };
  const group = field('groupId');
  const name = field('artifactId');
  const version = field('version');
  if (!group || !name || !version) throw new Error('a <parent> without groupId, artifactId and version');
  return { group, name, version };
}

// ---- Downloading and verifying ----

const digest = (algorithm, data) => crypto.createHash(algorithm).update(data).digest('hex');

async function get(url) {
  for (let attempt = 1; ; attempt++) {
    let response;
    try {
      response = await fetch(url);
    } catch (error) {
      if (attempt < 3) continue;
      throw new Error('cannot fetch ' + url + ': ' + error.message);
    }
    if (response.status === 404) return null;
    if (!response.ok) {
      if (attempt < 3 && response.status >= 500) continue;
      throw new Error('cannot fetch ' + url + ': HTTP ' + response.status);
    }
    return Buffer.from(await response.arrayBuffer());
  }
}

/** Downloads one file and verifies it against the .sha1 the repository provides */
async function getChecked(url) {
  const data = await get(url);
  if (data === null) return null;
  const sha1 = await get(url + '.sha1');
  if (sha1 === null) throw new Error(url + ' has no .sha1 to check against');
  const want = sha1.toString('utf8').trim().split(/\s+/)[0].toLowerCase();
  if (digest('sha1', data) !== want) throw new Error(url + ': SHA-1 does not match the repository\'s .sha1');
  return data;
}

/**
 * One coordinate: finds which repository has it, downloads all its files, returns [{ file, data }].
 * pomOnly is for parent poms: only the pom
 */
async function mirrorOne(coordinate, pomOnly = false) {
  const dir = coordinatePath(coordinate);
  const base = coordinate.name + '-' + coordinate.version;
  for (const repository of REPOSITORIES) {
    const at = repository + dir + '/';
    const pom = await getChecked(at + base + '.pom');
    if (pom === null) continue;
    const out = [{ file: base + '.pom', data: pom }];
    if (pomOnly) return out;
    const moduleData = await getChecked(at + base + '.module');
    if (moduleData !== null) {
      out.push({ file: base + '.module', data: moduleData });
      for (const { url, sha256 } of filesFromModule(JSON.parse(moduleData.toString('utf8')))) {
        const data = await get(at + url);
        if (data === null) throw new Error(at + url + ' is listed in the .module but missing');
        if (digest('sha256', data) !== sha256) throw new Error(at + url + ': SHA-256 does not match the .module');
        out.push({ file: url, data });
      }
    } else {
      for (const file of filesFromPom(pom.toString('utf8'), coordinate)) {
        const data = await getChecked(at + file);
        if (data === null) throw new Error(at + file + ' is missing (the pom says the library is there)');
        out.push({ file, data });
      }
    }
    return out;
  }
  throw new Error(coordinate.group + ':' + coordinate.name + ':' + coordinate.version +
                  ' is in neither Google\'s Maven repository nor Maven Central');
}

async function main([listFile, repoDir]) {
  if (!listFile || !repoDir) {
    console.error('usage: maven-mirror.mjs <components.txt> <maven-dir>');
    process.exit(1);
  }
  const coordinates = parseCoordinates(fs.readFileSync(listFile, 'utf8'));
  // Download everything into memory and verify it first, then write it all together: an error
  // halfway leaves no half-built repository
  const results = [];
  const done = new Set(coordinates.map(coordinatePath));
  const parents = [];
  const collect = (files) => {
    const pom = files.find((f) => f.file.endsWith('.pom'));
    const parent = parentOf(pom.data.toString('utf8'));
    if (parent !== null && !done.has(coordinatePath(parent))) {
      done.add(coordinatePath(parent));
      parents.push(parent);
    }
  };
  for (const coordinate of coordinates) {
    const files = await mirrorOne(coordinate);
    results.push([coordinate, files]);
    collect(files);
  }
  while (parents.length > 0) {
    const parent = parents.shift();
    const files = await mirrorOne(parent, true);
    results.push([parent, files]);
    collect(files);
  }
  let bytes = 0;
  for (const [coordinate, files] of results) {
    const dir = path.join(repoDir, ...coordinatePath(coordinate).split('/'));
    fs.mkdirSync(dir, { recursive: true });
    for (const { file, data } of files) {
      fs.writeFileSync(path.join(dir, file), data);
      bytes += data.length;
    }
  }
  console.log(coordinates.length + ' libraries and ' + (results.length - coordinates.length) + ' parent POMs, ' +
              (bytes / 1048576).toFixed(1) + ' MB, into ' + repoDir);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((error) => {
    console.error('maven-mirror: ' + error.message);
    process.exit(1);
  });
}
