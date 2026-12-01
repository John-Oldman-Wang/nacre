// Samples the tests need: compile the Java under fixtures/ into a jar with the JDK (with -g, so
// like android.jar it has local variable tables with the parameter names), and pack annotations.xml
// into annotations.zip, the same shape as the three things under platforms/android-XX/ in the SDK.
// Needs a JDK (javac and jar), which the android part of CI has.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures');

let cached = null;

export function fixture() {
  if (cached) return cached;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nacre-bindgen-'));
  const classes = path.join(dir, 'classes');
  const sources = [];
  const walk = (d) => {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, f.name);
      if (f.isDirectory()) walk(p);
      else if (f.name.endsWith('.java')) sources.push(p);
    }
  };
  walk(path.join(HERE, 'android'));
  execFileSync('javac', ['-encoding', 'UTF-8', '--release', '17', '-g', '-d', classes, ...sources], { stdio: 'pipe' });
  const jar = path.join(dir, 'android.jar');
  execFileSync('jar', ['cf', jar, '-C', classes, '.'], { stdio: 'pipe' });
  // annotations.zip has one annotations.xml per package
  const ann = path.join(dir, 'ann');
  fs.mkdirSync(path.join(ann, 'android', 'fixture'), { recursive: true });
  fs.copyFileSync(path.join(HERE, 'annotations.xml'), path.join(ann, 'android', 'fixture', 'annotations.xml'));
  const annotations = path.join(dir, 'annotations.zip');
  execFileSync('jar', ['cfM', annotations, '-C', ann, '.'], { stdio: 'pipe' });
  cached = {
    dir,
    jar: fs.readFileSync(jar),
    annotations: fs.readFileSync(annotations),
    apiVersions: fs.readFileSync(path.join(HERE, 'api-versions.xml'), 'utf8'),
  };
  return cached;
}
