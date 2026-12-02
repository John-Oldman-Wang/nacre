// Minimal Android example: a demo of the activity lifecycle.
//
// The runtime lives with the app's process, not with activities, and you can see it on the
// phone:
// - main.js runs only once, when the process starts. The whole UI (the scroll view scroller and
//   the screen inside it) is built then too, and stays the same set of JS objects
// - Each time an activity arrives, this scroller is put into it in activitycreate: rebuilt on
//   the new activity, with the tap count still there
// - After an activity is destroyed the UI becomes free again and the timer in the card keeps
//   running; the log below records activities coming and going
// To see activities destroyed on the phone: turn on "Don't keep activities" in Developer
// options, and leaving an activity destroys it
//
// To run: npm install && npx nacre generate . --runtime=source && npm run build,
// then ./gradlew installDebug in android/.

const started = performance.now();
const seconds = () => Math.floor((performance.now() - started) / 1000);

// ---- The part that persists across activities: built once when the process starts ----

const card = new LinearLayout();
card.orientation = 'vertical';
const cardBg = new GradientDrawable();
cardBg.color = '#ffffff';
cardBg.cornerRadius = 12;
cardBg.strokeWidth = 1;
cardBg.strokeColor = '#d0d4e4';
card.background = cardBg;
card.paddingStart = 16;
card.paddingTop = 16;
card.paddingEnd = 16;
card.paddingBottom = 16;
card.layout.margin = { top: 24 };

const cardTitle = new TextView();
cardTitle.text = '这张卡片是进程启动时建的';
cardTitle.textSize = 14;
cardTitle.textColor = '#666666';

let taps = 0;
const counter = new TextView();
counter.text = '点我';
counter.textSize = 28;
counter.textColor = '#3366cc';
counter.layout.margin = { top: 8, bottom: 8 };
counter.addEventListener('click', () => {
  taps++;
  counter.text = '点了 ' + taps + ' 次';
});

const clock = new TextView();
clock.textSize = 14;
clock.textColor = '#666666';
const tick = () => { clock.text = '运行时已经跑了 ' + seconds() + ' 秒，没有页面时也在走'; };
tick();
setInterval(tick, 1000);

card.addView(cardTitle);
card.addView(counter);
card.addView(clock);

// Recent events
const journal = new TextView();
journal.textSize = 13;
journal.textColor = '#555555';
journal.layout.margin = { top: 24 };
const entries = [];
function note(text) {
  entries.push(seconds() + ' 秒  ' + text);
  if (entries.length > 14) entries.shift();
  journal.text = entries.join('\n');
  console.log('[demo] ' + text);
}

// Window insets (safe area): the window size and how much each kind of inset takes on each side
// (dp), refreshed on every windowinsetschange
const insetsView = new TextView();
insetsView.textSize = 13;
insetsView.textColor = '#333333';
const insetsBg = new GradientDrawable();
insetsBg.color = '#fff8e1';
insetsBg.cornerRadius = 12;
insetsView.background = insetsBg;
insetsView.paddingStart = 12;
insetsView.paddingTop = 12;
insetsView.paddingEnd = 12;
insetsView.paddingBottom = 12;
insetsView.layout.margin = { top: 16 };
const insetKinds = ['systemBars', 'statusBars', 'navigationBars', 'displayCutout', 'ime',
                    'systemGestures', 'tappableElement'];
function showInsets(activity, number) {
  const c = activity.configuration;
  const head = '页面 ' + number + '，窗口 ' + c.screenWidth + '×' + c.screenHeight + ' dp';
  const insets = activity.windowInsets;
  if (insets === null) {
    insetsView.text = head + '\n还没有边衬（窗口还没挂到屏幕上）';
    return;
  }
  const r = (v) => Math.round(v * 10) / 10;
  const lines = insetKinds.map((kind) => {
    const i = insets[kind];
    return kind + '：' + [i.left, i.top, i.right, i.bottom].map(r).join(' / ');
  });
  insetsView.text = head + '\n边衬（dp，左 / 上 / 右 / 下）\n' + lines.join('\n');
}

// ---- The whole UI: built once when the process starts, reused by every activity ----

// LinearLayout doesn't scroll by itself, so content taller than the screen is clipped: wrap it
// in a ScrollView, which holds a single piece of content (contentView)
const scroller = new ScrollView();
scroller.background = new ColorDrawable('#f4f5fa');
scroller.isFillViewport = true;  // Stretch to fill when content is short; background reaches the bottom

const screen = new LinearLayout();
screen.orientation = 'vertical';
screen.paddingStart = 24;
screen.paddingEnd = 24;
screen.paddingTop = 48;

const title = new TextView();
title.textSize = 32;
title.textColor = '#222222';

const hint = new TextView();
hint.text = '离开这个页面（开着「不保留活动」时它就销毁了），再回来：还是同一个进程，main.js 不再跑，' +
            '新页面在 activitycreate 里放进同一个 screen，在新页面上重建，下面的点击次数还在。';
hint.textSize = 15;
hint.textColor = '#444444';
hint.layout.margin = { top: 12 };

screen.addView(title);
screen.addView(insetsView);
screen.addView(hint);
screen.addView(card);
screen.addView(journal);
scroller.contentView = screen;

// ---- Each activity ----

let pageCount = 0;
const pageNumbers = new WeakMap();  // activity -> its number (weak, so destroyed activities aren't kept)

application.addEventListener('activitycreate', (e) => {
  const activity = e.activity;
  const number = ++pageCount;
  pageNumbers.set(activity, number);

  title.text = '第 ' + number + ' 个页面';
  activity.contentView = scroller;
  showInsets(activity, number);

  // Keep the content clear of the status bar and navigation bar. Insets exist only once the window
  // is attached to the screen, and come again when they change
  activity.addEventListener('windowinsetschange', () => {
    const insets = activity.windowInsets;
    if (insets === null) return;
    screen.paddingTop = insets.systemBars.top + 24;
    screen.paddingBottom = insets.systemBars.bottom + 24;
    showInsets(activity, number);
    // To check insets in split screen: the window size and how much the system bars take on each
    // side (dp)
    const c = activity.configuration;
    const b = insets.systemBars;
    const r = (v) => Math.round(v * 10) / 10;
    note('页面 ' + number + ' 边衬：窗口 ' + c.screenWidth + '×' + c.screenHeight +
         '，systemBars 左上右下 ' + [b.left, b.top, b.right, b.bottom].map(r).join(' / '));
  });

  for (const type of ['start', 'resume', 'pause', 'stop']) {
    activity.addEventListener(type, () => note('页面 ' + number + '：' + type));
  }
  note('页面 ' + number + ' 建好了，现在有 ' + application.activities.length + ' 个页面');
});

application.addEventListener('activitydestroy', (e) => {
  const number = pageNumbers.get(e.activity) ?? '?';
  note('页面 ' + number + ' 销毁了，卡片变回自由的');
});

note('main.js 跑了（进程启动）');
