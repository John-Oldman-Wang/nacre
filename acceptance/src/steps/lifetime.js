// Object lifetimes: the kinds without a parent object, who holds them and when they're released.

import { collectGarbage } from '../support.js';

/**
 * @param {import("../main.js").StepContext} ctx
 * @returns {Promise<void>} resolves when all of this step's checks have run
 */
export function stepLifetime(ctx) {
  const { assert } = ctx;
  // ===== The three kinds without a parent object =====
  //
  // Views, gestures and pages all hang under some parent object, reachable from application all the
  // way down. The three kinds below have no parent object, yet the system keeps them alive and
  // sends them events:
  //
  //   CADisplayLink   held by the run loop once added to it, until invalidate
  //   WebSocket       held by the system's network session until the connection closes
  //   singletons      generalPasteboard, mainRunLoop: held by the system forever
  //
  // The JS side needs a matching ownership edge so the wrappers aren't collected and rebuilt while
  // these are alive.
  // **None of these get listeners, on purpose**: an object with listeners has another path that
  // keeps it alive, which would hide whether these edges are hooked up.
  const orphans = (async () => {
    /** @param {number} ms */
    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    /** @type {Set<string>} */
    const collected = new Set();
    const registry = new FinalizationRegistry((/** @type {string} */ name) => { collected.add(name); });
    // Fetched fresh every time, never stored in a local variable: storing it means holding it
    // ourselves, and then "the singleton's wrapper is still the original" would prove nothing
    const main = () => NSRunLoop.mainRunLoop;

    try {
      /** @type {any} */ (UIPasteboard.generalPasteboard).probe = '挂在剪贴板包装上';
      /** @type {any} */ (NSRunLoop.mainRunLoop).probe = '挂在 run loop 包装上';

      // Control: created but not added to a run loop, held by nobody
      (() => { registry.register(new CADisplayLink(), 'idle link'); })();
      // Drop the reference after adding it to the run loop
      const running = (() => {
        const link = new CADisplayLink();
        registry.register(link, 'running link');
        link.addToRunLoop(main(), { forMode: 'common' });
        return new WeakRef(link);
      })();
      // Added in two modes, then removed one at a time
      const twoModes = (() => {
        const link = new CADisplayLink();
        registry.register(link, 'two-mode link');
        link.addToRunLoop(main(), { forMode: 'default' });
        link.addToRunLoop(main(), { forMode: 'tracking' });
        return new WeakRef(link);
      })();
      // An open connection, with no listeners and no references
      const socket = (() => {
        const ws = new WebSocket('wss://echo.websocket.org');
        registry.register(ws, 'open socket');
        return new WeakRef(ws);
      })();
      // It only counts if it really connects. The public echo service rejects some handshakes
      // (measured: in the same run another one connected and this one got a bad response); a
      // rejected connection closes itself and is collected, which is correct. Polling here would
      // hold on to it, so clear it right after each check
      let socketOpened = false;
      for (let i = 0; i < 80; i++) {
        let peek = socket.deref();
        const state = peek === undefined ? WebSocket.CLOSED : peek.readyState;
        peek = undefined;
        if (state === WebSocket.OPEN) { socketOpened = true; break; }
        if (state === WebSocket.CLOSED) break;
        await sleep(100);
      }
      const reachable = socketOpened;

      const ranOnce = await collectGarbage();
      console.log('--- 生命周期：没有父对象的三类 ---');
      if (!ranOnce) {
        console.log('  ! 对照组没被回收，GC 没跑到，这一组未验证');
        return;
      }
      assert('对照：没进 run loop 的 display link 被回收', collected.has('idle link'), true);
      assert('在 run loop 上的 display link 没被回收', collected.has('running link'), false);
      assert('在两个模式上的 display link 没被回收', collected.has('two-mode link'), false);
      assert('单例 generalPasteboard：GC 后还是原来那个包装',
             /** @type {any} */ (UIPasteboard.generalPasteboard).probe, '挂在剪贴板包装上');
      assert('单例 mainRunLoop：GC 后还是原来那个包装',
             /** @type {any} */ (NSRunLoop.mainRunLoop).probe, '挂在 run loop 包装上');
      if (reachable) {
        assert('打开着的 WebSocket 没被回收', collected.has('open socket'), false);
      } else {
        console.log('  ! 被测的连接没连上（公开的 echo 服务拒了这次握手），' +
                    '「打开着的 WebSocket」这两条未验证');
      }

      // --- Release: after invalidating, removing and closing, they must be collectable ---
      //
      // The WeakRef is deref'd only here, once, and the local variable is cleared right after:
      // holding it would pin the object ourselves
      let link = running.deref();
      if (link !== undefined) link.invalidate();
      link = undefined;

      let both = twoModes.deref();
      if (both !== undefined) both.removeFromRunLoop(main(), { forMode: 'default' });
      both = undefined;
      await collectGarbage();
      assert('两个模式摘掉一个：还在另一个上，没被回收', collected.has('two-mode link'), false);
      both = twoModes.deref();
      if (both !== undefined) both.removeFromRunLoop(main(), { forMode: 'tracking' });
      both = undefined;

      let ws = socket.deref();
      if (ws !== undefined) {
        ws.close();
        for (let i = 0; i < 50 && ws.readyState !== WebSocket.CLOSED; i++) await sleep(100);
      }
      ws = undefined;

      const ranTwice = await collectGarbage();
      if (!ranTwice) {
        console.log('  ! 第二轮 GC 没跑到，「放开」这几条未验证');
        return;
      }
      assert('invalidate 之后的 display link 被回收', collected.has('running link'), true);
      assert('两个模式都摘掉之后被回收', collected.has('two-mode link'), true);
      if (reachable) {
        assert('关闭之后的 WebSocket 被回收', collected.has('open socket'), true);
      }
    } catch (err) {
      console.log('  ✗ 「生命周期」用例整体出错:', err && /** @type {Error} */ (err).message);
    } finally {
      console.log('--- 生命周期：以上断言跑完 ---');
    }
  })();

  // ===== Adding listeners doesn't change an object's lifetime =====
  //
  // The old approach: once an object got a listener it went into a global strong-reference set, and
  // only came out after all its listeners were removed. So a button taken off the screen, or a
  // button on a page popped off the navigation stack, if it had listeners that nobody removed one
  // by one, was never collected, along with everything its callbacks captured.
  //
  // Now whether an object lives depends on one thing only: whether it's reachable from application.
  // On the tree it's alive, and so are its listeners; off the tree and held by nobody in JS, it's
  // collected. Same as the Web.
  const listenerHost = ctx.section('生命周期（点右边的按钮，先点返回、再把卡片拖走）', 44);

  // ===== The system changing ownership by itself (needs real touches) =====
  //
  // The user tapping the navigation bar's back button, or dragging a modal page down, acts on UIKit
  // directly with a finger; JS calls no method. The runtime must notice these two things itself and
  // release the "navigation stack holds the page" and "presenter holds the presented page" edges in
  // time, or the departing page stays held.
  //
  // The probe has **no listeners at all**, so the JS side gets no notification and can only force
  // GC periodically and look at the result. With a listener (say, a router reading the stack on
  // show), that read would fix the edge, and we couldn't tell whether the runtime kept up on its
  // own.
  /**
   * @param {string} title
   * @param {string} text
   */
  const plainPage = (title, text) => {
    const page = new UIViewController();
    page.title = title;
    page.view.backgroundColor = 'systemBackground';
    const label = new UILabel();
    label.text = text;
    label.numberOfLines = 0;
    label.textAlignment = 'center';
    label.frame = new CGRect(24, 120, 320, 120);
    page.view.addSubview(label);
    return page;
  };
  const openProbe = UIButton.buttonWithType('system');
  openProbe.setTitle('系统返回 / 拖走探针 ↑', { forState: ['normal'] });
  openProbe.backgroundColor = UIColor.systemTealColor;
  openProbe.setTitleColor(UIColor.whiteColor, { forState: ['normal'] });
  openProbe.layer.cornerRadius = 10;
  openProbe.frame = new CGRect(76, 0, 220, 44);
  listenerHost.addSubview(openProbe);
  openProbe.addEventListener('click', () => {
    /** @type {Set<string>} */
    const alive = new Set();
    // Each line carries "seconds since the pop". Only if the second page is collected a few seconds
    // apart from the other two does it show that tapping back released the second page by itself;
    // all three in the same second means only the card was dragged away
    const openedAt = performance.now();
    const probeRegistry = new FinalizationRegistry((/** @type {string} */ label) => {
      alive.delete(label);
      console.log('  ✓ 真实触摸：' + label + '被回收了（弹出后第 ' +
                  Math.round((performance.now() - openedAt) / 1000) + ' 秒）');
    });
    // No references kept after creation: from then on they're held only by native's and the
    // runtime's ownership edges
    (() => {
      const first = plainPage('第一页', '第 2 步：等十秒左右，\n再把这张卡片向下拖走');
      const second = plainPage('第二页', '第 1 步：点左上角的「第一页」返回');
      const sheetNav = new UINavigationController(first);
      sheetNav.pushViewController(second, { animated: false });
      sheetNav.modalPresentationStyle = 'pageSheet';
      /** @type {[object, string][]} */
      const tracked = [
        [second, '被系统返回弹出的第二页'],
        [first, '被拖走的导航控制器里的第一页'],
        [sheetNav, '被拖走的导航控制器'],
      ];
      for (const [target, label] of tracked) {
        alive.add(label);
        probeRegistry.register(target, label);
      }
      ctx.vc.presentViewController(sheetNav, { animated: true });
    })();
    console.log('  探针已弹出：先点返回，等日志里出现「第二页被回收了」，再把卡片拖走');
    let rounds = 0;
    const watch = async () => {
      await collectGarbage(4000);
      rounds++;
      if (alive.size === 0) {
        console.log('  ✓ 真实触摸：探针的三个对象都被回收了，系统返回和拖走之后持有边都放开了');
        return;
      }
      if (rounds >= 18) {
        console.log('  ✗ 真实触摸：90 秒了还没被回收：' + [...alive].join('、'));
        return;
      }
      setTimeout(watch, 1500);
    };
    setTimeout(watch, 3000);
  });
  const listeners = (async () => {
    /** @param {number} ms */
    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    /** @type {Set<string>} */
    const collected = new Set();
    const registry = new FinalizationRegistry((/** @type {string} */ name) => { collected.add(name); });
    const noop = () => {};

    try {
      // --- On the tree: drop the JS references; the listeners must still be there ---
      let taps = 0;
      (() => {
        const control = new UIControl();
        control.frame = new CGRect(16, 0, 44, 44);
        control.addEventListener('touchupinside', () => { taps++; });
        listenerHost.addSubview(control);
        registry.register(control, 'attached control');
      })();

      // --- Off the tree, held by nobody: must be collected even with listeners ---
      /** @type {[string, () => EventTarget, string][]} */
      const loose = [
        ['游离的 UIControl', () => new UIControl(), 'touchupinside'],
        ['游离的 UIScrollView', () => new UIScrollView(), 'scroll'],
        ['游离的手势识别器', () => new UITapGestureRecognizer(), 'ended'],
        ['游离的 UIViewController', () => new UIViewController(), 'dismiss'],
        ['游离的 UINavigationController', () => new UINavigationController(), 'show'],
        ['游离的 UIBarButtonItem', () => new UIBarButtonItem({ title: 'x' }), 'click'],
        ['没加进图层的动画', () => new CABasicAnimation(), 'stop'],
        ['没进 run loop 的 display link', () => new CADisplayLink(), 'tick'],
      ];
      for (const [label, make, type] of loose) {
        (() => {
          const target = make();
          target.addEventListener(type, noop);
          registry.register(target, label);
        })();
      }
      // The callback captures the object itself: the most common pattern. A cycle in JS doesn't
      // prevent collection
      (() => {
        const control = new UIControl();
        control.addEventListener('touchdown', () => { control.isEnabled = false; });
        registry.register(control, '回调捕获着自己的 UIControl');
      })();
      // Added, then removed
      (() => {
        const control = new UIControl();
        control.addEventListener('touchdown', noop);
        listenerHost.addSubview(control);
        control.removeFromSuperview();
        registry.register(control, '摘下来的 UIControl');
      })();
      // An already invalidated display link whose listener wasn't removed
      (() => {
        const link = new CADisplayLink();
        link.addEventListener('tick', noop);
        link.addToRunLoop(NSRunLoop.mainRunLoop, { forMode: 'common' });
        link.invalidate();
        registry.register(link, '失效之后的 display link（监听器没移）');
      })();

      const ran = await collectGarbage();
      console.log('--- 生命周期：加监听器不改变对象的寿命 ---');
      if (!ran) {
        console.log('  ! 对照组没被回收，GC 没跑到，这一组未验证');
        return;
      }
      for (const [label] of loose) assert(label + '：被回收', collected.has(label), true);
      assert('回调捕获着自己的 UIControl：被回收', collected.has('回调捕获着自己的 UIControl'), true);
      assert('摘下来的 UIControl：被回收', collected.has('摘下来的 UIControl'), true);
      assert('失效之后的 display link（监听器没移）：被回收',
             collected.has('失效之后的 display link（监听器没移）'), true);

      assert('在树上的 UIControl：没被回收', collected.has('attached control'), false);
      // Fetch it back from its parent view and go through a real native dispatch
      // Find it by type, not by position: the same section also has the probe's button. Measured:
      // sending touchupinside to a UIButton also triggers its click, so finding the wrong one would
      // pop the probe up
      const again = /** @type {UIControl | undefined} */ (
        listenerHost.subviews.find((v) => v instanceof UIControl && !(v instanceof UIButton)));
      if (again === undefined) {
        console.log('  ✗ 在树上的 UIControl 从父视图里找不回来了');
        return;
      }
      again.sendActionsForControlEvents(['touchupinside']);
      await sleep(300);
      assert('在树上的 UIControl：GC 之后监听器还在，事件照常到', taps, 1);

      // --- Pages still on the stack must not be collected ---
      //
      // The same structure as the probe above (a navigation controller in a card, two pages, no
      // listeners at all), but this one isn't touched: the pages are still on screen, and all three
      // objects must stay alive. This is the baseline for the real-touch check: "the second page is
      // collected after tapping back" only means something if "without tapping it isn't collected"
      // holds.
      await sleep(3000);   // stay out of the way of the modal step's own presentation
      await (() => {
        const first = plainPage('自动断言', '这张卡片会自己关掉');
        const second = plainPage('自动断言', '这张卡片会自己关掉');
        const stack = new UINavigationController(first);
        stack.pushViewController(second, { animated: false });
        stack.modalPresentationStyle = 'pageSheet';
        registry.register(second, '栈顶的页面');
        registry.register(first, '栈底的页面');
        registry.register(stack, '被呈现的导航控制器');
        return ctx.vc.presentViewController(stack, { animated: false });
      })();
      await sleep(800);    // wait for didShow to pass: it rebuilds the ownership edges from the native stack
      if (!(await collectGarbage())) {
        console.log('  ! GC 没跑到，「还在栈里的页面」这一组未验证');
        return;
      }
      assert('还在屏幕上：栈顶的页面没被回收', collected.has('栈顶的页面'), false);
      assert('还在屏幕上：栈底的页面没被回收', collected.has('栈底的页面'), false);
      assert('还在屏幕上：被呈现的导航控制器没被回收', collected.has('被呈现的导航控制器'), false);
      await ctx.vc.dismissViewController({ animated: false });
      if (!(await collectGarbage())) {
        console.log('  ! GC 没跑到，「关掉之后被回收」这一组未验证');
        return;
      }
      assert('程序关掉之后：栈顶的页面被回收', collected.has('栈顶的页面'), true);
      assert('程序关掉之后：栈底的页面被回收', collected.has('栈底的页面'), true);
      assert('程序关掉之后：被呈现的导航控制器被回收', collected.has('被呈现的导航控制器'), true);
    } catch (err) {
      console.log('  ✗ 「监听器不改变寿命」用例整体出错:', err && /** @type {Error} */ (err).message);
    } finally {
      console.log('--- 生命周期：监听器这一组跑完 ---');
    }
  })();
  // These two parts each wait several seconds (with idle waits in between), and they're all GC
  // checks. Hand them back so the later steps that occupy the main thread queue up behind them
  return Promise.allSettled([orphans, listeners]).then(() => {});
}
