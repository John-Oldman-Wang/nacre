<script setup>
// One editor in the middle with two files: the iOS project's main.js on top, the Android
// project's below. Both are typed at the same time, one step at a time (the page, the title, the
// button, the listener); after each step the iPhone on the left and the Android phone on the right
// show the result. At the end both buttons are tapped three times.
//
// Both programs are real: they pass the strict type check against @nacrejs/types and
// @nacrejs/types/android. What the phones show is what that code does
import { ref, reactive, onMounted, onBeforeUnmount } from 'vue';

const props = defineProps({ t: { type: Object, required: true } });

const IOS = [
  "application.addEventListener('sceneconnect', (e) => {",
  "  const win = new UIWindow(e.scene);",
  "  const page = new UIViewController();",
  "  page.view.backgroundColor = 'systemBackground';",
  "  win.rootViewController = page;",
  "  win.makeKeyAndVisible();",
  "  const title = new UILabel();",
  "  title.text = 'Hello, Nacre';",
  "  title.font = UIFont.boldSystemFontOfSize(34);",
  "  title.frame = new CGRect(24, 120, 342, 44);",
  "  page.view.addSubview(title);",
  "  const button = UIButton.buttonWithType('system');",
  "  button.setTitle('Tap me', { forState: ['normal'] });",
  "  button.frame = new CGRect(24, 180, 120, 44);",
  "  page.view.addSubview(button);",
  "  let count = 0;",
  "  button.addEventListener('click', () => {",
  "    title.text = `Taps: ${++count}`;",
  "  });",
  "});",
];
const ANDROID = [
  "application.addEventListener('activitycreate', (e) => {",
  "  const page = new FrameLayout();",
  "  e.activity.contentView = page;",
  "  const title = new TextView();",
  "  title.text = 'Hello, Nacre';",
  "  title.textSize = 34;",
  "  title.typeface = Typeface.create(null, { weight: 700 });",
  "  title.layout = { margin: { start: 24, top: 120 } };",
  "  page.addView(title);",
  "  const button = new TextView();",
  "  button.text = 'Tap me';",
  "  button.background = new RippleDrawable('#330a84ff');",
  "  button.layout = { margin: { start: 24, top: 180 } };",
  "  page.addView(button);",
  "  let count = 0;",
  "  button.addEventListener('click', () => {",
  "    title.text = `Taps: ${++count}`;",
  "  });",
  "});",
];
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
// Each step: [iOS lines, Android lines], then what it shows on both phones
const STEPS = [
  { lines: [range(0, 5), range(0, 2)], show: 'page' },
  { lines: [range(6, 10), range(3, 8)], show: 'label' },
  { lines: [range(11, 14), range(9, 13)], show: 'button' },
  { lines: [range(15, 19), range(14, 18)], show: null },
];
const LISTENER = [range(16, 18), range(15, 17)];

// Good-enough highlighting: keywords, class names, strings, numbers, method names
const KW = /^(const|let|new|null)$/;
const TY = /^(UI[A-Za-z]+|CGRect|FrameLayout|TextView|Typeface|RippleDrawable)$/;
function tokens(line) {
  const out = [];
  const re = /(`[^`]*`|'[^']*'|\d+|[A-Za-z_]+|\s+|.)/g;
  let m;
  while ((m = re.exec(line))) {
    const s = m[0];
    let c = '';
    if (s[0] === "'" || s[0] === '`') c = 's';
    else if (/^\d/.test(s)) c = 'n';
    else if (KW.test(s)) c = 'k';
    else if (TY.test(s)) c = 'ty';
    else if (/^[a-zA-Z]+$/.test(s) && line[m.index + s.length] === '(') c = 'f';
    out.push([s, c]);
  }
  return out;
}
const SRC = [IOS, ANDROID];
const TOKENS = SRC.map((src) => src.map(tokens));
function cut(k, i, n) {
  const out = [];
  let left = n;
  for (const [s, c] of TOKENS[k][i]) {
    if (left <= 0) break;
    out.push([s.slice(0, left), c]);
    left -= s.length;
  }
  return out;
}

// panes[k][i] = { parts, ran, caret }: the lines typed so far in each file
const panes = ref([[], []]);
const lit = ref(false);
const caption = ref('');
const pulse = reactive(['', '']);
const blank = () => ({ title: '', titleOn: false, btnOn: false, press: false, touch: false, down: false, ripple: 0 });
const phones = reactive([blank(), blank()]);
const root = ref(null);

let runId = 0;
let reduce = false;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function fire(dir) {
  pulse[0] = pulse[1] = '';
  requestAnimationFrame(() => (pulse[0] = pulse[1] = dir));
}

function reset() {
  panes.value = [[], []];
  lit.value = false;
  caption.value = '';
  Object.assign(phones[0], blank());
  Object.assign(phones[1], blank());
}

// Shows the first n characters of a step's lines in file k (a line break counts as one)
function reveal(k, step, n) {
  let used = 0;
  for (const i of STEPS[step].lines[k]) {
    const len = SRC[k][i].length;
    if (n <= used) break;
    const lines = panes.value[k];
    if (!lines[i]) lines[i] = reactive({ parts: [], ran: false, caret: false });
    lines[i].parts = cut(k, i, n - used);
    used += len + 1;
  }
  const lines = panes.value[k];
  lines.forEach((l) => (l.caret = false));
  const last = lines[lines.length - 1];
  if (last) last.caret = true;
}

function mark(k, list, on) {
  for (const i of list) if (panes.value[k][i]) panes.value[k][i].ran = on;
}

function show(what) {
  if (what === 'page') { lit.value = true; caption.value = props.t.captions.page; }
  if (what === 'label') { for (const p of phones) { p.title = 'Hello, Nacre'; p.titleOn = true; } caption.value = props.t.captions.label; }
  if (what === 'button') { for (const p of phones) p.btnOn = true; caption.value = props.t.captions.button; }
}

async function tap(id, n) {
  for (const p of phones) p.touch = true;
  await sleep(350); if (id !== runId) return;
  for (const p of phones) { p.down = true; p.press = true; p.ripple++; }
  await sleep(160);
  for (const p of phones) { p.down = false; p.press = false; }
  fire('back');
  [0, 1].forEach((k) => mark(k, LISTENER[k], true));
  await sleep(500); if (id !== runId) return;
  for (const p of phones) p.title = `Taps: ${n}`;
  await sleep(300);
  [0, 1].forEach((k) => mark(k, LISTENER[k], false));
  for (const p of phones) p.touch = false;
}

async function play() {
  const id = ++runId;
  reset();
  for (let s = 0; s < STEPS.length; s++) {
    const lens = [0, 1].map((k) => STEPS[s].lines[k].reduce((n, i) => n + SRC[k][i].length + 1, 0));
    const total = Math.max(...lens);
    for (let c = 0; c <= total; c++) {
      if (id !== runId) return;
      [0, 1].forEach((k) => reveal(k, s, Math.round((c * lens[k]) / total)));
      await sleep(14 + Math.random() * 22);
    }
    [0, 1].forEach((k) => panes.value[k].forEach((l) => (l.caret = false)));
    if (STEPS[s].show) {
      [0, 1].forEach((k) => mark(k, STEPS[s].lines[k], true));
      fire('go');
      await sleep(320); if (id !== runId) return;
      show(STEPS[s].show);
      await sleep(1100);
      [0, 1].forEach((k) => mark(k, STEPS[s].lines[k], false));
    } else await sleep(200);
  }
  [0, 1].forEach((k) => { const l = panes.value[k]; l[l.length - 1].caret = true; });
  caption.value = props.t.captions.tap;
  await sleep(700);
  for (let n = 1; n <= 3; n++) {
    if (id !== runId) return;
    await tap(id, n);
    await sleep(700);
  }
  await sleep(2600);
  if (id === runId) play();
}

function showFinal() {
  runId++;
  reset();
  panes.value = SRC.map((src, k) => src.map((line, i) => reactive({ parts: cut(k, i, line.length), ran: false, caret: false })));
  lit.value = true;
  for (const p of phones) Object.assign(p, { title: 'Taps: 3', titleOn: true, btnOn: true });
}

function replay() { reduce ? showFinal() : play(); }

let io;
onMounted(() => {
  reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  io = new IntersectionObserver((es) => {
    if (es[0].isIntersecting) { io.disconnect(); replay(); }
  }, { threshold: 0.3 });
  io.observe(root.value);
});
onBeforeUnmount(() => { runId++; io && io.disconnect(); });
</script>

<template>
  <div ref="root">
    <div class="live">
      <!-- iPhone: the screen is drawn at 390 × 844 pt and scaled down -->
      <div class="phone ios" aria-hidden="true">
        <div class="screen nh-ios-screen" :class="{ lit }">
          <div class="island" />
          <div class="status"><span>12:00</span><span>●●● ▮</span></div>
          <div class="pt">
            <div class="v title" :class="{ on: phones[0].titleOn }">{{ phones[0].title }}</div>
            <div class="v btn" :class="{ on: phones[0].btnOn, press: phones[0].press }">Tap me
              <span class="touch" :class="{ on: phones[0].touch, down: phones[0].down }" />
            </div>
          </div>
          <div class="home" />
        </div>
        <div class="label">iPhone</div>
      </div>

      <div class="bridge left" aria-hidden="true"><div class="wire" /><div class="pill">Nacre</div><div class="pulse" :class="pulse[0]" /></div>

      <div class="editor">
        <div class="bar"><i style="background:#ff5f57" /><i style="background:#febc2e" /><i style="background:#28c840" /><em>Nacre</em></div>
        <div v-for="(lines, k) in panes" :key="k" class="file" :class="k === 0 ? 'f-ios' : 'f-android'">
          <div class="tab"><b>{{ k === 0 ? 'iOS' : 'Android' }}</b><span>src/main.js</span></div>
          <pre><span v-for="(l, i) in lines" :key="i" class="ln" :class="{ ran: l && l.ran }"><template v-if="l"><span v-for="(p, j) in l.parts" :key="j" :class="p[1]">{{ p[0] }}</span><span v-if="l.caret" class="caret" /></template>{{ '\n' }}</span></pre>
        </div>
      </div>

      <div class="bridge right" aria-hidden="true"><div class="wire" /><div class="pill">Nacre</div><div class="pulse" :class="pulse[1]" /></div>

      <!-- Android phone: the screen is drawn at 412 × 915 dp and scaled down. The app's theme is
           light, so the screen stays white in dark mode too -->
      <div class="phone android" aria-hidden="true">
        <div class="screen" :class="{ lit }">
          <div class="punch" />
          <div class="status"><span>12:00</span><span>▾ ▮</span></div>
          <div class="pt">
            <div class="v title" :class="{ on: phones[1].titleOn }">{{ phones[1].title }}</div>
            <div class="v btn" :class="{ on: phones[1].btnOn }">Tap me
              <span :key="phones[1].ripple" class="ripple" :class="{ go: phones[1].ripple > 0 }" />
              <span class="touch" :class="{ on: phones[1].touch, down: phones[1].down }" />
            </div>
          </div>
          <div class="gesture" />
        </div>
        <div class="label">Android</div>
      </div>
    </div>
    <div class="cap" aria-live="polite">{{ caption }}</div>
    <button class="replay" type="button" @click="replay">{{ t.replay }}</button>
  </div>
</template>

<style scoped>
.live {
  display: grid;
  grid-template-columns: 280px 44px minmax(0, 1fr) 44px 280px;
  grid-template-areas: "ios bl ed br an";
  align-items: center;
  background: var(--vp-c-bg-alt);
  border-radius: 28px;
  padding: 28px;
}
.phone.ios { grid-area: ios; }
.bridge.left { grid-area: bl; }
.editor { grid-area: ed; }
.bridge.right { grid-area: br; }
.phone.android { grid-area: an; }

/* The editor */
.editor { min-width: 0; background: #1f1f24; border-radius: 14px; overflow: hidden; box-shadow: 0 20px 50px rgba(0, 0, 0, .18); }
.bar { display: flex; align-items: center; gap: 8px; height: 34px; padding: 0 14px; background: #2a2a30; }
.bar i { width: 11px; height: 11px; border-radius: 50%; }
.bar em { margin-left: auto; font: 11px var(--vp-font-family-mono); font-style: normal; color: #6b6b74; }
.file + .file { border-top: 1px solid #34343b; }
.tab { display: flex; align-items: baseline; gap: 8px; padding: 9px 16px 0; font: 11.5px var(--vp-font-family-mono); color: #8a8a93; }
.tab b { font-weight: 600; color: #c9c9d1; }
pre { margin: 0; padding: 6px 0 10px; font: 12px/18px var(--vp-font-family-mono); color: #e8e8ec; overflow-x: auto; counter-reset: ln; }
.file.f-ios pre { min-height: calc(20 * 18px + 16px); }
.file.f-android pre { min-height: calc(19 * 18px + 16px); }
.ln { display: block; padding-right: 16px; white-space: pre; transition: background .4s; }
.ln::before { counter-increment: ln; content: counter(ln); display: inline-block; width: 34px; padding-right: 14px; text-align: right; color: #55555e; }
.ln.ran { background: rgba(125, 211, 252, .1); }
.caret { display: inline-block; width: 2px; height: 14px; background: #7dd3fc; vertical-align: -2px; animation: blink 1s steps(1) infinite; }
@keyframes blink { 50% { opacity: 0; } }
.k { color: #ff7ab2; } .ty { color: #5dd8ff; } .s { color: #fc6a5d; } .n { color: #d0bf69; } .f { color: #67b7a4; }

/* The wires: the iOS file (top half) to the iPhone, the Android file (bottom half) to the
   Android phone */
.bridge { position: relative; align-self: stretch; }
.wire { position: absolute; left: 0; right: 0; height: 2px; background: linear-gradient(90deg, #c7d2fe, #bae6fd, #a7f3d0, #fbcfe8); opacity: .7; }
.left .wire, .left .pulse, .left .pill { top: 25%; }
.right .wire, .right .pulse, .right .pill { top: 70%; }
.pill { position: absolute; left: 50%; z-index: 1; transform: translate(-50%, -50%); writing-mode: vertical-rl; font-size: 10px; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; color: var(--vp-c-text-2); background: var(--vp-c-bg); border: 1px solid var(--vp-c-divider); border-radius: 99px; padding: 12px 5px; }
.pulse { position: absolute; left: 0; width: 10px; height: 10px; margin-top: -4px; border-radius: 50%; background: radial-gradient(circle at 35% 35%, #fff, #bae6fd 60%, #c7d2fe); box-shadow: 0 0 12px 4px rgba(125, 211, 252, .7); opacity: 0; }
/* "go" runs from the editor to the phone: leftwards on the left, rightwards on the right */
.left .pulse.go, .right .pulse.back { animation: to-left .55s ease-in-out; }
.right .pulse.go, .left .pulse.back { animation: to-right .55s ease-in-out; }
@keyframes to-right { 0% { left: 0; opacity: 0; } 15%, 85% { opacity: 1; } 100% { left: calc(100% - 10px); opacity: 0; } }
@keyframes to-left { 0% { left: calc(100% - 10px); opacity: 0; } 15%, 85% { opacity: 1; } 100% { left: 0; opacity: 0; } }

/* The phones */
.phone { --w: 280px; width: var(--w); justify-self: center; }
.screen { position: relative; overflow: hidden; background: #000; transition: background .5s; }
.label { margin-top: 12px; text-align: center; font-size: 12.5px; font-weight: 600; letter-spacing: .04em; color: var(--vp-c-text-3); }
.pt { position: absolute; left: 0; top: 0; transform-origin: 0 0; }
.v { position: absolute; opacity: 0; transform: translateY(8px) scale(.98); transition: opacity .45s, transform .45s cubic-bezier(.2, .8, .2, 1); }
.v.on { opacity: 1; transform: none; }
.title { white-space: nowrap; font-weight: 700; }
.touch { position: absolute; top: 50%; width: 54px; height: 54px; margin-top: -27px; border-radius: 50%; background: rgba(127, 127, 127, .25); border: 2px solid rgba(127, 127, 127, .3); opacity: 0; transition: opacity .2s, transform .2s; pointer-events: none; }
.touch.on { opacity: 1; }
.touch.down { transform: scale(.82); }

/* iPhone: 390 × 844 pt */
.ios .screen { --fg: #000; --bgc: #fff; height: calc(var(--w) * 1.98); border-radius: calc(var(--w) * .15); box-shadow: 0 0 0 10px #111, 0 0 0 12px #3a3a3c, 0 24px 60px 10px rgba(0, 0, 0, .25); }
.ios .screen.lit { background: var(--bgc); }
.ios .pt { width: 390px; height: 844px; transform: scale(calc(280 / 390)); }
.ios .island { position: absolute; top: 3.2%; left: 50%; width: 30%; height: 4.2%; transform: translateX(-50%); background: #000; border-radius: 99px; z-index: 3; }
.ios .status { position: absolute; top: 3.6%; left: 9%; right: 8%; display: flex; justify-content: space-between; font-size: 12px; font-weight: 600; color: var(--fg); opacity: 0; transition: opacity .5s; z-index: 2; }
.ios .lit .status { opacity: 1; }
.ios .home { position: absolute; bottom: 1.2%; left: 50%; width: 36%; height: 4px; transform: translateX(-50%); border-radius: 2px; background: var(--fg); opacity: 0; transition: opacity .5s; }
.ios .lit .home { opacity: .85; }
.ios .title { left: 24px; top: 120px; height: 44px; line-height: 44px; font-size: 34px; color: var(--fg); font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', var(--vp-font-family-base); }
.ios .btn { left: 24px; top: 180px; width: 120px; height: 44px; line-height: 44px; font-size: 17px; color: #0a84ff; transition: opacity .45s, transform .45s cubic-bezier(.2, .8, .2, 1), color .1s; font-family: -apple-system, BlinkMacSystemFont, var(--vp-font-family-base); }
.ios .btn.press { color: rgba(10, 132, 255, .35); }
.ios .touch { left: 4px; }

/* Android phone: 412 × 915 dp */
.android .screen { height: calc(var(--w) * 2.22); border-radius: calc(var(--w) * .1); box-shadow: 0 0 0 9px #1b1b1d, 0 0 0 11px #3a3a3c, 0 24px 60px 10px rgba(0, 0, 0, .25); }
.android .screen.lit { background: #fff; }
.android .pt { width: 412px; height: 915px; transform: scale(calc(280 / 412)); }
.android .punch { position: absolute; top: 1.6%; left: 50%; width: 3.6%; aspect-ratio: 1; transform: translateX(-50%); background: #000; border-radius: 50%; z-index: 3; }
.android .status { position: absolute; top: 1.3%; left: 7%; right: 7%; display: flex; justify-content: space-between; font-size: 11px; font-weight: 500; color: #1f1f1f; opacity: 0; transition: opacity .5s; z-index: 2; font-family: Roboto, 'Google Sans', var(--vp-font-family-base); }
.android .lit .status { opacity: 1; }
.android .gesture { position: absolute; bottom: 1%; left: 50%; width: 28%; height: 3px; transform: translateX(-50%); border-radius: 2px; background: #1f1f1f; opacity: 0; transition: opacity .5s; }
.android .lit .gesture { opacity: .7; }
.android .title { left: 24px; top: 120px; font-size: 34px; line-height: 1.33; color: #000; font-family: Roboto, 'Google Sans', var(--vp-font-family-base); }
.android .btn { left: 24px; top: 180px; font-size: 14px; line-height: 1.33; color: #000; overflow: hidden; font-family: Roboto, var(--vp-font-family-base); }
.android .ripple { position: absolute; left: 50%; top: 50%; width: 120px; height: 120px; margin: -60px 0 0 -60px; border-radius: 50%; background: rgba(10, 132, 255, .2); transform: scale(0); opacity: 0; pointer-events: none; }
.android .ripple.go { animation: ripple .6s ease-out; }
@keyframes ripple { 0% { transform: scale(0); opacity: 1; } 70% { opacity: 1; } 100% { transform: scale(1); opacity: 0; } }
.android .btn { overflow: visible; }
.android .touch { left: 50%; margin-left: -27px; }

.cap { text-align: center; font-size: 14px; color: var(--vp-c-text-2); margin-top: 18px; min-height: 22px; }
.replay { display: block; margin: 6px auto 0; font-size: 13px; color: var(--vp-c-brand-1); cursor: pointer; }

/* Narrower: the editor on top, the two phones side by side below it */
@media (max-width: 1180px) {
  .live { grid-template-columns: 1fr 1fr; grid-template-areas: "ed ed" "ios an"; gap: 28px 16px; }
  .bridge { display: none; }
  .phone { --w: 240px; align-self: start; }
  .ios .pt { transform: scale(calc(240 / 390)); }
  .android .pt { transform: scale(calc(240 / 412)); }
}
/* Phone widths: two phones, their bezels (12px outside each screen) and the gap fit the box */
@media (max-width: 640px) {
  .live { padding: 16px; border-radius: 20px; gap: 28px 32px; }
  .phone { --w: 124px; }
  .ios .pt { transform: scale(calc(124 / 390)); }
  .android .pt { transform: scale(calc(124 / 412)); }
  .ios .status, .android .status { display: none; }
  pre { font-size: 11px; }
}
@media (max-width: 360px) {
  .phone { --w: 104px; }
  .ios .pt { transform: scale(calc(104 / 390)); }
  .android .pt { transform: scale(calc(104 / 412)); }
}
@media (prefers-reduced-motion: reduce) {
  .caret, .pulse, .ripple { animation: none; }
}
</style>

<style>
/* The iPhone's page background is the system color, which turns black in dark mode. Vue's scoped
   styles can't express "an ancestor is .dark", so it goes here */
.dark .nh-ios-screen { --fg: #fff; --bgc: #000; }
.dark .nh-ios-screen.lit { outline: 1px solid #2c2c2e; outline-offset: -1px; }
</style>
