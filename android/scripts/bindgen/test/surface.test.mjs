// The hand-written side: Android has no type definitions yet, so what JS currently has is read from
// the built-in scripts themselves - they are run in Node (with stubbed native entry points), and we
// look at the members on each class's prototype
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readSurface, kotlinClassMaps } from '../surface.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');

test('the built-in scripts run to the end in Node, and native classes and members can be read', () => {
  const s = readSurface(REPO);
  assert.deepEqual(s.failures, [], 'a part fails to run: the stubs need extending');
  const text = s.classes.get('TextView');
  assert.ok(text, 'TextView is a native class');
  assert.equal(text.native, true);
  assert.ok(text.members.has('text'));
  assert.ok(text.members.has('textSize'));
  assert.equal(text.parent, 'View');
  assert.ok(s.classes.get('View').members.has('alpha'));
  assert.ok(!s.classes.get('TextView').members.has('alpha'), 'inherited members are not its own');
  assert.ok(s.classes.get('Typeface').statics.has('create'));
});

test('classes that are not native do not count (such as Event)', () => {
  const s = readSurface(REPO);
  assert.equal(s.classes.get('Event'), undefined);
  assert.equal(s.classes.get('URL'), undefined);
});

test('registered in Kotlin: JS class name → full Java class name', () => {
  const maps = kotlinClassMaps([
    { file: 'A.kt', text: 'import android.widget.TextView\nimport android.view.View\n' +
      'override val classes = mapOf(\n  View::class.java to "View",\n  TextView::class.java to "TextView",\n' +
      '  NacreWebView::class.java to "WebView",\n)\n' },
    { file: 'C.kt', text: 'import android.graphics.drawable.ColorDrawable\noverride val classes = buildMap {\n' +
      '  put(ColorDrawable::class.java, "ColorDrawable")\n}\n' },
    { file: 'B.kt', text: 'package nacre.runtime\nimport android.webkit.WebView\ninternal class NacreWebView(c: Context) : WebView(c) {}\n' },
  ]);
  assert.equal(maps.get('TextView'), 'android.widget.TextView');
  assert.equal(maps.get('View'), 'android.view.View');
  assert.equal(maps.get('WebView'), 'android.webkit.WebView', 'our own subclass maps to the class it extends');
  assert.equal(maps.get('ColorDrawable'), 'android.graphics.drawable.ColorDrawable', 'the put style inside buildMap');
});

test('the real repository: the classes registered in Kotlin match', () => {
  const s = readSurface(REPO);
  assert.equal(s.java.get('TextView'), 'android.widget.TextView');
  assert.equal(s.java.get('RecyclerView'), 'androidx.recyclerview.widget.RecyclerView');
  assert.equal(s.java.get('WebView'), 'android.webkit.WebView');
});
