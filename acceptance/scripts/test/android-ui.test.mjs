// The part used by the test server's /ui to read the phone's screen structure: parsing the XML
// written by uiautomator dump into a list of nodes.
//
//   cd acceptance && npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseUiDump } from '../lib/android-ui.mjs';

const xml = `<?xml version='1.0' encoding='UTF-8' standalone='yes' ?>
<hierarchy rotation="0">
  <node index="0" text="" resource-id="" class="android.widget.FrameLayout" package="com.test.test" content-desc="" bounds="[0,0][1080,2400]">
    <node index="0" text="余额 &amp; 收益" resource-id="" class="android.widget.TextView" package="com.test.test" content-desc="" bounds="[0,100][540,160]" />
    <node index="1" text="" resource-id="" class="android.view.View" package="com.test.test" content-desc="刷新 &quot;余额&quot;" checkable="true" checked="true" clickable="true" long-clickable="true" scrollable="false" selected="true" bounds="[540,100][666,226]" />
    <node index="2" text="a&lt;b&gt;c &#x4E2D; &#20013; &apos;" resource-id="" class="android.widget.EditText" package="com.test.test" content-desc="" bounds="[0,300][1080,420]"/>
  </node>
</hierarchy>`;

test('one entry per node, in document order', () => {
  const nodes = parseUiDump(xml);
  assert.deepEqual(nodes.map((n) => n.className), [
    'android.widget.FrameLayout', 'android.widget.TextView', 'android.view.View', 'android.widget.EditText',
  ]);
});

test('extracts text, content-desc and bounds, decoding entities into characters', () => {
  const nodes = parseUiDump(xml);
  assert.deepEqual(nodes[1], {
    text: '余额 & 收益', contentDesc: '', className: 'android.widget.TextView', checkable: false, checked: false,
    clickable: false, longClickable: false, scrollable: false, selected: false, bounds: [0, 100, 540, 160],
  });
  assert.equal(nodes[2].contentDesc, '刷新 "余额"');
  assert.equal(nodes[3].text, "a<b>c 中 中 '");
});

test('checkable and checked are booleans; a node without them is neither', () => {
  const nodes = parseUiDump(xml);
  assert.equal(nodes[2].checkable, true);
  assert.equal(nodes[2].checked, true);
  assert.equal(nodes[3].checkable, false);
  assert.equal(nodes[3].checked, false);
});

test('clickable, long-clickable, scrollable and selected are booleans; missing is false', () => {
  const nodes = parseUiDump(xml);
  assert.deepEqual([nodes[2].clickable, nodes[2].longClickable, nodes[2].scrollable, nodes[2].selected],
                   [true, true, false, true]);
  assert.deepEqual([nodes[3].clickable, nodes[3].longClickable, nodes[3].scrollable, nodes[3].selected],
                   [false, false, false, false]);
});

test('throws on XML that is not a uiautomator dump', () => {
  assert.throws(() => parseUiDump('ERROR: could not get idle state.'), /not a uiautomator dump/);
});

test('an empty hierarchy without nodes gives an empty array', () => {
  assert.deepEqual(parseUiDump("<?xml version='1.0' ?><hierarchy rotation=\"0\"></hierarchy>"), []);
});
