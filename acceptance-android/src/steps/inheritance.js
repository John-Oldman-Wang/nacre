// Inheritance in the JS layer: a JS class can extend a native class, but inheritance exists only in
// the JS layer. The native side always creates the nearest native class on the prototype chain;
// there is no JS subclass type in the native world; methods a subclass overrides only take effect
// for JS's own calls, the system never calls them. Whatever the system has to tell JS goes through
// events only.
// Constructors take no arguments: a view is free when created and gets a native object only once
// attached to a tree.

/**
 * What was thrown: "没抛" (not thrown) if nothing was thrown, otherwise the error's name
 * @param {() => unknown} fn
 */
function thrown(fn) {
  try {
    fn();
    return '没抛';
  } catch (err) {
    return err instanceof Error ? err.name : typeof err;
  }
}

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** @param {import("../main.js").StepContext} ctx */
export async function stepInheritance(ctx) {
  const { assert } = ctx;
  const activity = /** @type {Activity} */ (ctx.activity);
  console.log('  --- JS 层的继承 ---');

  class Card extends TextView {
    #flips = 0;
    constructor() {
      super();
      this.label = '卡片';
      this.text = '开';
    }
    toggle() {
      this.#flips++;
      this.text = this.text === '开' ? '关' : '开';
      return this.#flips;
    }
    // The system never calls it: the override only takes effect for JS's own calls
    onDraw() {
      this.drawCalls = (this.drawCalls || 0) + 1;
    }
  }

  const card = new Card();
  assert('new 子类不传参数能建', card instanceof Card, true);
  assert('子类实例也是 TextView', card instanceof TextView, true);
  assert('子类实例也是 View', card instanceof View, true);
  assert('子类实例建出来是自由的', card.activity, null);
  assert('构造函数里设的 text 读得回来', card.text, '开');
  assert('子类自己的字段', /** @type {any} */ (card).label, '卡片');
  assert('子类的方法和私有字段', card.toggle(), 1);
  assert('子类的方法改了文字', card.text, '关');

  class Row extends LinearLayout {}
  const row = new Row();
  assert('继承具体的布局类能建', row instanceof Row && row instanceof ViewGroup, true);
  row.addView(card);
  assert('children 里是同一个子类实例', row.children[0] === card, true);
  assert('children 里的还是子类', row.children[0] instanceof Card, true);
  assert('子视图的 parent 是子类的布局', card.parent === row, true);

  class Grandchild extends Card {}
  const grand = new Grandchild();
  assert('隔两层继承也能建', grand instanceof Card && grand.text === '开', true);

  // ===== What cannot be constructed =====
  class MyGroup extends ViewGroup {}
  assert('继承抽象类 ViewGroup，new 抛 TypeError', thrown(() => new MyGroup()), 'TypeError');
  // @ts-expect-error Activity is created by the system only
  class MyActivity extends Activity {}
  // @ts-expect-error the subclass inherits the private constructor
  assert('继承 Activity，new 抛 TypeError', thrown(() => new MyActivity()), 'TypeError');

  // ===== The system does not call JS overrides =====
  // Attach to the screen and let the system really draw a few frames (the vertical slice step has
  // finished, so replace the activity's content); onDraw in the subclass is just an ordinary JS
  // method that the system cannot see
  const screen = new LinearLayout();
  screen.paddingTop = 160;
  screen.addView(row);
  activity.contentView = screen;
  card.text = '画出来了';
  await sleep(500);
  assert('子类实例挂上了', card.activity === activity && row.activity === activity, true);
  assert('挂上之后 children 里还是同一个子类实例', screen.children[0] === row && row.children[0] === card, true);
  assert('挂上之后改的文字读得回来', card.text, '画出来了');
  assert('子类里的 onDraw 系统不会来调', /** @type {any} */ (card).drawCalls, undefined);
}
