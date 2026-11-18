// Native classes are final: subclassing them is refused at the moment of construction, instead of
// handing back a silent empty shell.
//
// This section also guards against three kinds of "no native object" problems, which used to share
// one message:
//   1. Subclassing a native class → Illegal constructor, naming both classes
//   2. Object.create              → Illegal invocation, same as Chrome
//   3. new UIWindow()             → not bound to a scene yet; this is a **valid** state, and
//                                   its message stays the same

import { assert } from '../support.js';

/**
 * @param {string} label
 * @param {() => unknown} fn
 * @param {string} needle a fragment that must appear in the error message
 */
function throws(label, fn, needle) {
  try {
    fn();
    assert(label, '没抛', '抛 ' + needle);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    assert(label, message.includes(needle) ? needle : message, needle);
  }
}

export function stepSubclass() {
  console.log('--- 原生类是 final ---');

  // ---- 1. Subclassing: throws at construction, naming the subclass and the base class ----
  // For constructible classes the type layer **can't stop** extends: TypeScript has no final, and
  // it can only turn "can be new'd" and "can't be extended" on or off together. So the four class
  // declarations below all compile; only the runtime rejects them.
  class MyView extends UIView {}
  class MyLabel extends UILabel { constructor() { super(); this.visits = 0; } }
  class MyPage extends UIViewController {}
  // Write an explicit public constructor: NSObject's is protected, and without one the subclass
  // inherits that visibility, so new MyObject() would already be an error at the type layer and the
  // runtime couldn't be tested
  class MyObject extends NSObject { constructor() { super(); } }
  // Classes made only by factories have a private constructor, which blocks extends as well
  // @ts-expect-error
  class MyColor extends UIColor {}

  throws('继承 UIView 构造时就抛', () => new MyView(),
         'MyView extends UIView, but subclassing native classes is not supported yet');
  // Leaf classes used to be subclassable; this is the only behavior change in this step: from
  // working to explicitly refused
  throws('叶子类 UILabel 也一样（以前能用）', () => new MyLabel(),
         'MyLabel extends UILabel');
  throws('继承 UIViewController', () => new MyPage(), 'MyPage extends UIViewController');
  // @ts-expect-error the private constructor makes new a compile error too
  throws('继承工厂专造的类', () => new MyColor(), 'MyColor extends UIColor');
  throws('继承根类 NSObject', () => new MyObject(), 'MyObject extends NSObject');

  // ---- 2. Classes that can't be constructed themselves ----
  // @ts-expect-error NSObject is an abstract shell
  throws('new NSObject()', () => new NSObject(), 'NSObject cannot be constructed');
  // @ts-expect-error same as above
  throws('new UIResponder()', () => new UIResponder(), 'UIResponder cannot be constructed');
  // @ts-expect-error same as above
  throws('new UIScene()', () => new UIScene(), 'UIScene cannot be constructed');
  // @ts-expect-error UIBarItem is an abstract base class
  throws('new UIBarItem()', () => new UIBarItem(),
         'UIBarItem is abstract; construct UIBarButtonItem instead');
  // @ts-expect-error made only by factories
  throws('new UIColor()', () => new UIColor(),
         'UIColor is created by the runtime, not by new');

  // ---- 3. Object.create: the prototype chain is right, but no constructor ever ran ----
  const ghostView = /** @type {UIView} */ (Object.create(UIView.prototype));
  throws('Object.create 读属性', () => ghostView.frame, 'frame: Illegal invocation');
  // This used to throw a V8 internal error, Cannot read properties of undefined (reading 'get')
  throws('Object.create 挂监听器', () => ghostView.addEventListener('x', () => {}),
         'Illegal invocation');
  throws('Object.create 派发事件', () => ghostView.dispatchEvent(new Event('x')),
         'Illegal invocation');
  throws('Object.create 当参数传', () => new UIView().addSubview(ghostView),
         'has no native object yet');
  assert('Object.create 的原型链本来就该是对的', ghostView instanceof UIView, true);

  // ---- 4. Control: not yet bound to a scene is a valid state, and its message must differ from
  // the ones above ----
  const unbound = new UIWindow();
  throws('new UIWindow() 读属性仍报「还没连接到场景」',
         () => unbound.rootViewController,
         'this object is not connected to a scene yet');

  // ---- 5. Ordinary construction: every one must still work ----
  assert('new UIView()', new UIView() instanceof UIView, true);
  assert('new UILabel()', new UILabel().text, null);   // the default is nil, not an empty string
  assert('new UIImageView()', new UIImageView() instanceof UIImageView, true);
  assert('new UIScrollView()', new UIScrollView().isScrollEnabled, true);
  assert('new UIStackView([...])', new UIStackView([new UIView()]).arrangedSubviews.length, 1);
  assert('new UIViewController()', new UIViewController().title, null);
  assert('new UIButton()', new UIButton().isEnabled, true);
  assert('new UIBarButtonItem({...})', new UIBarButtonItem({ title: '完成' }).title, '完成');
  assert('new UILayoutGuide()', new UILayoutGuide() instanceof UILayoutGuide, true);
  assert('new UINavigationController(root)',
         new UINavigationController(new UIViewController()).viewControllers.length, 1);
  assert('new Blob([...])', new Blob(['hi']).size, 2);

  // ---- 6. The wrapper factory still works (it no longer goes through the constructor) ----
  // UIColor constants, CALayer and anchors are all made by factories; being able to read properties
  // shows this path isn't broken
  const probe = new UIView();
  probe.backgroundColor = UIColor.systemRedColor;
  // Wrapper identity is checked directly on UIColor: properties already read as strings
  assert('工厂建的 UIColor 还是同一个包装',
         UIColor.systemRedColor === UIColor.systemRedColor, true);
  assert('写 UIColor 对象，读回语义色的名字', probe.backgroundColor, 'systemRed');
  assert('工厂建的 CALayer 可用', typeof probe.layer.cornerRadius, 'number');
  assert('工厂建的锚点可用', probe.widthAnchor instanceof NSLayoutDimension, true);
}
