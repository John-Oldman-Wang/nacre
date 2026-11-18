// CGAffineTransform and UIView.transform.
//
// The static factories (scale / rotation / translation) are all computed in JS: those few C
// functions on the ObjC side are pure arithmetic, with no need to cross the bridge. Only the six
// numbers cross the bridge.

/** @param {import("../main.js").StepContext} ctx */
export function stepTransform(ctx) {
  const { assert, vc } = ctx;

  console.log('--- CGAffineTransform ---');

  // Round to 4 decimal places before comparing; comparing floats directly is not realistic
  const r4 = (/** @type {number} */ n) => Math.round(n * 10000) / 10000;

  // ---- Factories ----
  const identity = CGAffineTransform.identity;
  assert('identity 是单位矩阵', identity.isIdentity, true);
  assert('identity 的 a', identity.a, 1);

  const twice = CGAffineTransform.scale(2);
  assert('scale(2) 两轴都是 2', twice.a + ',' + twice.d, '2,2');
  assert('scale 不动平移', twice.tx + ',' + twice.ty, '0,0');
  const wide = CGAffineTransform.scale(2, 3);
  assert('scale(2, 3) 分开给', wide.a + ',' + wide.d, '2,3');

  const moved = CGAffineTransform.translation(10, 20);
  assert('translation 只动 tx/ty', moved.tx + ',' + moved.ty, '10,20');
  assert('translation 的对角线还是 1', moved.a + ',' + moved.d, '1,1');

  // Rotation is in radians, same as Core Graphics
  const quarter = CGAffineTransform.rotation(Math.PI / 2);
  assert('rotation(π/2) 的 a', r4(quarter.a), 0);
  assert('rotation(π/2) 的 b', r4(quarter.b), 1);
  assert('rotation(π/2) 的 c', r4(quarter.c), -1);
  assert('rotation(π/2) 的 d', r4(quarter.d), 0);

  // ---- concat / invert ----
  const both = twice.concat(moved);
  assert('先缩放再平移：缩放部分', both.a + ',' + both.d, '2,2');
  assert('先缩放再平移：平移不被缩放', both.tx + ',' + both.ty, '10,20');
  const other = moved.concat(twice);
  assert('换个顺序，平移就被缩放了', other.tx + ',' + other.ty, '20,40');

  const back = twice.invert();
  assert('scale(2) 的逆是 0.5', back && back.a, 0.5);
  assert('乘回去是单位矩阵', twice.concat(/** @type {any} */ (back)).isIdentity, true);
  // A matrix with determinant 0 is not invertible: returns null; it neither throws nor quietly
  // gives the identity matrix
  assert('不可逆时返回 null', CGAffineTransform.scale(0).invert(), null);

  // ---- Fields are read-only, like other structs ----
  try {
    // @ts-expect-error struct fields are read-only
    twice.a = 5;
    console.log('  ✗ 居然写进去了');
  } catch (err) {
    console.log('  ✓ 写字段被拒:', err.message.slice(0, 50) + '…');
  }
  try {
    // @ts-expect-error missing fields
    vc.view.transform = { a: 1, b: 0 };
    console.log('  ✗ 缺字段居然通过了');
  } catch (err) {
    console.log('  ✓ 缺字段被拒:', err.message.slice(0, 48) + '…');
  }

  // ---- Set on a view: round trip across the bridge ----
  const block = new UIView();
  block.backgroundColor = UIColor.systemYellowColor;
  block.layer.cornerRadius = 8;
  block.frame = new CGRect(24, 12, 40, 40);
  ctx.section('transform：旋转 30°、放大 1.2 倍', 64).addSubview(block);

  assert('view 默认是单位矩阵', block.transform.isIdentity, true);
  assert('读出来是 CGAffineTransform', block.transform instanceof CGAffineTransform, true);

  block.transform = CGAffineTransform.scale(1.2).concat(
    CGAffineTransform.rotation(Math.PI / 6));
  const readBack = block.transform;
  assert('过桥往返：a', r4(readBack.a), r4(1.2 * Math.cos(Math.PI / 6)));
  assert('过桥往返：b', r4(readBack.b), r4(1.2 * Math.sin(Math.PI / 6)));
  assert('非单位矩阵了', readBack.isIdentity, false);

  // ---- This is the most important pitfall: frame no longer means anything ----
  // UIKit's rule: when transform is not the identity, frame reports the **bounding box after the
  // transform**, while bounds and center are unaffected
  const framed = block.frame;
  const bounded = block.bounds;
  assert('bounds 不受 transform 影响', bounded.width, 40);
  assert('frame 变成了变换后的包围盒', framed.width > 40, true);
  assert('frame 的宽按 |a|+|c| 算',
         r4(framed.width), r4(40 * (Math.abs(readBack.a) + Math.abs(readBack.c))));
  assert('center 也不受影响', block.center.x, 44);

  // Set back to the identity and frame is restored
  block.transform = CGAffineTransform.identity;
  assert('换回单位矩阵，frame 恢复', block.frame.width, 40);

  // Leave a rotated yellow block on screen
  block.transform = CGAffineTransform.scale(1.2).concat(
    CGAffineTransform.rotation(Math.PI / 6));
  console.log('  ✓ 屏幕上：一个转了 30° 放大 1.2 倍的黄块');
}
