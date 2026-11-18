import { customEventWorks, enumIgnored, ENUM_IGNORED } from '../support.js';
// UIScrollView: scrolling, the two layout guides, event coalescing.

/** @param {import("../main.js").StepContext} ctx */

export function stepScroll(ctx) {
  const { assert, vc } = ctx;
  // ===== UIScrollView =====
  //
  // Scrolling is driven by the main thread; JS only receives notifications. So besides the
  // properties, this section mainly checks two things: that the events really reach JS, and that
  // several scrolls in the same turn are coalesced into one.
  console.log('--- UIScrollView ---');
  {
    const page = vc.view;
    const root = ctx.section('UIScrollView：滚动、事件合并（滑它）', 150);
    const guide = root.safeAreaLayoutGuide;

    const scroller = new UIScrollView();
    assert('是 UIView 的子类', scroller instanceof UIView, true);
    assert('默认能滚', scroller.isScrollEnabled, true);
    assert('默认回弹', scroller.bounces, true);
    assert('默认不翻页', scroller.isPagingEnabled, false);
    assert('默认不锁方向', scroller.isDirectionalLockEnabled, false);
    assert('默认内容小也不纵向拖', scroller.alwaysBounceVertical, false);
    assert('默认显示纵向指示条', scroller.showsVerticalScrollIndicator, true);
    assert('默认指示条外观', scroller.indicatorStyle, 'default');
    assert('默认 inset 自适应行为', scroller.contentInsetAdjustmentBehavior, 'automatic');
    assert('默认减速速率', scroller.decelerationRate, 'normal');
    assert('默认点状态栏回顶', scroller.scrollsToTop, true);
    assert('默认延迟交出触摸', scroller.delaysContentTouches, true);
    assert('一开始偏移是 0', scroller.contentOffset.y, 0);
    assert('一开始没在拖', scroller.isDragging, false);
    assert('一开始没在减速', scroller.isDecelerating, false);

    scroller.translatesAutoresizingMaskIntoConstraints = false;
    scroller.backgroundColor = UIColor.systemBackgroundColor;
    scroller.layer.borderWidth = 2;
    scroller.layer.borderColor = UIColor.systemTealColor;
    scroller.layer.cornerRadius = 10;
    scroller.clipsToBounds = true;
    root.addSubview(scroller);

    // The content: a vertical stack, the standard way to write a long form on iOS
    const column = new UIStackView();
    // The stack itself must turn it off too: the stack turns it off for its arranged views, but
    // nobody does it for the stack itself
    column.translatesAutoresizingMaskIntoConstraints = false;
    column.axis = 'vertical';
    column.spacing = 6;
    scroller.addSubview(column);
    for (let i = 1; i <= 12; i++) {
      const cell = new UILabel();
      cell.text = '第 ' + i + ' 行';
      cell.textAlignment = 'center';
      cell.backgroundColor = i % 2 ? UIColor.secondarySystemBackgroundColor
                                   : UIColor.tertiarySystemBackgroundColor;
      column.addArrangedSubview(cell);
      NSLayoutConstraint.activateConstraints([
        cell.heightAnchor.constraintEqualToConstant(36),
      ]);
    }

    const content = scroller.contentLayoutGuide;
    const frame = scroller.frameLayoutGuide;
    assert('contentLayoutGuide 是 UILayoutGuide', content instanceof UILayoutGuide, true);
    assert('两个 guide 不是同一个', content === frame, false);
    assert('guide 读两次是同一个包装', scroller.contentLayoutGuide === content, true);
    assert('guide 的 owningView 就是它', content.owningView === scroller, true);

    NSLayoutConstraint.activateConstraints([
      scroller.leadingAnchor.constraintEqualToAnchor(guide.leadingAnchor, { constant: 16 }),
      scroller.trailingAnchor.constraintEqualToAnchor(guide.trailingAnchor, { constant: -16 }),
      scroller.bottomAnchor.constraintEqualToAnchor(guide.bottomAnchor),
      scroller.heightAnchor.constraintEqualToConstant(150),
      // Pin the four edges to contentLayoutGuide: the content decides how big the content is
      column.topAnchor.constraintEqualToAnchor(content.topAnchor),
      column.bottomAnchor.constraintEqualToAnchor(content.bottomAnchor),
      column.leadingAnchor.constraintEqualToAnchor(content.leadingAnchor),
      column.trailingAnchor.constraintEqualToAnchor(content.trailingAnchor),
      // Pin the width to frameLayoutGuide: no horizontal scrolling
      column.widthAnchor.constraintEqualToAnchor(frame.widthAnchor),
    ]);
    page.layoutIfNeeded();

    // contentSize wasn't set by hand; the constraints worked it out
    const expectedHeight = 12 * 36 + 11 * 6;
    assert('contentSize 由约束算出来', scroller.contentSize.height, expectedHeight);
    assert('contentSize 宽 = 可视宽（横向不滚）',
           scroller.contentSize.width, scroller.frame.width);
    assert('内容比可视区高，所以能滚',
           scroller.contentSize.height > scroller.frame.height, true);
    // This scroller doesn't touch the safe area, so the system added nothing to the inset
    assert('adjustedContentInset 这里等于 contentInset',
           scroller.adjustedContentInset.top, scroller.contentInset.top);

    // ---- Deceleration rate: a number or a named value ----
    scroller.decelerationRate = 'fast';
    assert('fast 读回字符串', scroller.decelerationRate, 'fast');
    // Measured: UIKit **snaps** any number to one of the two named values (the nearest wins), so
    // decelerationRate really only has two settings, normal / fast. The header doesn't say this.
    scroller.decelerationRate = 0.95;
    assert('实测：0.95 被吸附成 fast', scroller.decelerationRate, 'fast');
    scroller.decelerationRate = 0.994;
    assert('实测：0.994 被吸附成 normal（两值的中点往上）',
           scroller.decelerationRate, 'normal');
    scroller.decelerationRate = 1.5;
    assert('实测：超范围也不抛，吸附成 normal', scroller.decelerationRate, 'normal');
    scroller.decelerationRate = 'normal';

    // ---- The indicator insets are a struct ----
    scroller.verticalScrollIndicatorInsets = new UIEdgeInsets(4, 0, 4, 0);
    assert('指示条边距往返', scroller.verticalScrollIndicatorInsets.top, 4);
    scroller.flashScrollIndicators();

    // ---- Invalid values must throw ----
    assert('不认识的 indicatorStyle：不抛、值不变', enumIgnored(() => {
      // @ts-expect-error no such style
      scroller.indicatorStyle = 'gray';
    }, () => scroller.indicatorStyle), ENUM_IGNORED);
    assert('不认识的减速速率：不抛、值不变', enumIgnored(() => {
      // @ts-expect-error not a named value
      scroller.decelerationRate = 'slow';
    }, () => scroller.decelerationRate), ENUM_IGNORED);
    // ---- Dismissing the keyboard while dragging: keyboardDismissMode ----
    // Natively it's a property of UIScrollView. It used to exist only on UITextView; now it's
    // defined on UIScrollView and subclasses get it by inheritance. The default was measured with a
    // probe before the multi-line input step was written (a UITextView without a window gives
    // none); for a plain scroll view the header says the default is also none, not measured
    // separately
    assert('滚动视图：默认拖动时不收键盘', scroller.keyboardDismissMode, 'none');
    for (const mode of /** @type {UIScrollViewKeyboardDismissMode[]} */ (
           ['onDrag', 'interactive', 'onDragWithAccessory', 'interactiveWithAccessory',
            'none'])) {
      scroller.keyboardDismissMode = mode;
      assert('滚动视图：keyboardDismissMode = ' + mode, scroller.keyboardDismissMode, mode);
    }
    scroller.keyboardDismissMode = 'onDrag';
    assert('滚动视图：keyboardDismissMode 写错：不抛、值不变', enumIgnored(() => {
      // @ts-expect-error no such value
      scroller.keyboardDismissMode = 'drag';
    }, () => scroller.keyboardDismissMode), ENUM_IGNORED);
    assert('滚动视图：写错之后还是写错之前的 onDrag', scroller.keyboardDismissMode, 'onDrag');
    // A non-string value also counts as "an unrecognized value": a warning and the value unchanged,
    // not converted with String()
    assert('滚动视图：keyboardDismissMode 给数字：不抛、值不变', enumIgnored(() => {
      // @ts-expect-error requires one of the five names
      scroller.keyboardDismissMode = 1;
    }, () => scroller.keyboardDismissMode), ENUM_IGNORED);
    scroller.keyboardDismissMode = 'none';
    // There's only one: defined on UIScrollView's prototype; UITextView no longer has its own
    assert('滚动视图：keyboardDismissMode 定义在 UIScrollView 上',
           Object.prototype.hasOwnProperty.call(UIScrollView.prototype, 'keyboardDismissMode'),
           true);
    assert('滚动视图：UITextView 靠继承得到，自己不再定义一份',
           Object.prototype.hasOwnProperty.call(UITextView.prototype, 'keyboardDismissMode'),
           false);
    // Other subclasses get it too: a collection view is a scroll view
    assert('滚动视图：UICollectionView 也继承到了',
           'keyboardDismissMode' in UICollectionView.prototype, true);

    // An unrecognized event name is not rejected; it's treated as a custom event (like EventTarget
    // in browsers)
    assert('滚动视图：不认识的事件名当自定义事件', customEventWorks(scroller, 'not-a-real-event'), '收到一次');

    // ---- Events: coalescing is the most important check in this step ----
    let scrollCount = 0;
    /** @type {string[]} */
    const scrollLog = [];
    const onScroll = () => { scrollCount++; };
    scroller.addEventListener('scroll', onScroll);
    for (const t of ['dragbegin', 'dragend', 'deceleratebegin', 'decelerateend',
                     'scrollanimationend']) {
      scroller.addEventListener(t, (e) => { scrollLog.push(e.type); });
    }

    // These all have to wait for the window to really be up: measured, writing contentOffset before
    // becomevisible, UIScrollView doesn't call the delegate at all (that's how the assertion below
    // was found)
    setTimeout(() => {
      // Write the offset three times in a row in the same turn: native didScroll is called three
      // times, but only one dispatch should be queued for JS. The event carries no data, so
      // coalescing loses nothing
      scrollCount = 0;
      scroller.contentOffset = new CGPoint(0, 10);
      scroller.contentOffset = new CGPoint(0, 20);
      scroller.contentOffset = new CGPoint(0, 30);
      assert('偏移写进去了', scroller.contentOffset.y, 30);

      setTimeout(() => {
        assert('同一轮三次滚动合并成一个 scroll 事件', scrollCount, 1);

        // Scroll back to the top with animation and wait for scrollanimationend
        scrollCount = 0;
        scroller.setContentOffset(new CGPoint(0, 0), { animated: true });
        /** @param {number} left */
        function waitAnim(left) {
          if (scrollLog.includes('scrollanimationend') || left <= 0) {
            assert('动画结束发了 scrollanimationend',
                   scrollLog.includes('scrollanimationend'), true);
            // Only assert "it was sent", not "more than once": the runtime coalesces scrolls in the
            // same turn into one, and this animation is only 30pt; when the main thread is busy the
            // whole of it falls between two JS turns and is coalesced into one. The count is
            // printed to show the trend, but isn't a pass condition
            assert('动画期间 scroll 也在发', scrollCount >= 1, true);
            console.log('  实测：这段动画里收到 ' + scrollCount + ' 个 scroll 事件');

            // After the scroll listener is removed, native shouldn't even keep the delegate
            // attached
            scroller.removeEventListener('scroll', onScroll);
            scrollCount = 0;
            scroller.contentOffset = new CGPoint(0, 40);
            setTimeout(() => {
              assert('removeEventListener 之后收不到 scroll', scrollCount, 0);
              scroller.contentOffset = new CGPoint(0, 0);
              // For real swipes: attach it again, and count how many dispatches one swipe makes
              let frames = 0;
              let firstAt = 0;
              scroller.addEventListener('scroll', () => {
                if (frames === 0) firstAt = Date.now();
                frames++;
              });
              scroller.addEventListener('decelerateend', () => {
                console.log('  ✓ 真实滑动：一次滑动派发了 ' + frames + ' 次 scroll，历时 ' +
                            (Date.now() - firstAt) + ' ms，最终偏移 ' +
                            Math.round(scroller.contentOffset.y));
                console.log('  ✓ 真实滑动的事件顺序 = ' +
                            scrollLog.filter((t) => t !== 'scrollanimationend').join(' → '));
              });
              console.log('  ✓ 列表已上屏，等着被滑');
            }, 60);
            return;
          }
          setTimeout(() => waitAnim(left - 1), 10);
        }
        waitAnim(80);
      }, 40);
    }, 400);
  }
}
