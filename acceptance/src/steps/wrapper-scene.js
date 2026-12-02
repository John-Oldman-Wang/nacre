// Identity of native object wrappers, and UIWindowScene / UISceneSession.
//
// This part runs at the top level of the script, so it is imported for its side effects: execution
// order is the import order in src/main.js.

// ===== Acceptance cases for native object wrappers + UIWindowScene =====

console.log('--- UIWindowScene 类 ---');
console.log('typeof UIWindowScene =', typeof UIWindowScene);
// @ts-expect-error scenes are created by the system and cannot be constructed directly
try { new UIWindowScene(); console.log('✗ 居然构造成功了'); }
catch (e) { console.log('✓ 不可构造:', e.constructor.name + ':', e.message); }

console.log('--- 启动时 scenes 应该是空的 ---');
console.log('application.scenes.length =', application.scenes.length,
            '（场景在 didFinishLaunching 之后才接入）');

application.addEventListener('sceneconnect', (e) => {
  const scene = e.scene;
  console.log('✓ 收到 sceneconnect');
  console.log('  scene instanceof UIWindowScene =', scene instanceof UIWindowScene);
  console.log('  scene instanceof EventTarget   =', scene instanceof EventTarget);
  console.log('  activationState =', scene.activationState);

  // Identity: the same native object must return the same JS wrapper
  const fromList = application.scenes[0];
  console.log('  === application.scenes[0] =', scene === fromList);

  // What identity means in practice: custom properties attached to a wrapper must read back
  // @ts-expect-error attaching custom properties to a native object is allowed at runtime
  scene.myData = { 页面: '首页' };
  console.log('  自定义属性能从另一处读回 =',
              /** @type {any} */ (application.scenes[0]).myData?.页面 === '首页');

  console.log('  再取一次还是同一个 =', application.scenes[0] === fromList);

  console.log('  --- session ---');
  const session = scene.session;
  console.log('  session instanceof UISceneSession =', session instanceof UISceneSession);
  console.log('  role =', session.role);
  console.log('  persistentIdentifier =', session.persistentIdentifier);
  console.log('  session 身份也一致 =', scene.session === session);

  console.log('  --- session.userInfo 往返 ---');
  console.log('  初始值 =', JSON.stringify(session.userInfo));
  session.userInfo = { 类型: '收件箱', 数量: 42, 已读: true, 列表: [1, 2] };
  console.log('  写入后读回 =', JSON.stringify(session.userInfo));
  // Property lists have no null: checked before writing, throws DataCloneError
  try {
    session.userInfo = { 有个空值: null };
    console.log('  ✗ 含 null 写入居然没抛，读回 =', JSON.stringify(session.userInfo));
  } catch (e) {
    console.log(e.name === 'DataCloneError' ? '  ✓ 含 null 写入抛 DataCloneError' : '  ✗ 含 null 写入抛的是 ' + e.name,
                e.message);
  }
  session.userInfo = null;
  console.log('  置空后 =', JSON.stringify(session.userInfo));

  console.log('  --- 可读写属性 ---');
  console.log('  isFullScreen =', scene.isFullScreen);
  console.log('  title 原值 =', JSON.stringify(scene.title));
  scene.title = '来自 JS 的标题';
  console.log('  写入后读回 =', JSON.stringify(scene.title));
  scene.subtitle = '副标题';
  console.log('  subtitle =', JSON.stringify(scene.subtitle));

  console.log('  --- 场景级生命周期事件（按 HOME 再切回来触发）---');
  for (const type of ['active', 'inactive', 'foreground', 'background']) {
    scene.addEventListener(type, (ev) => {
      console.log('✓ 场景事件:', ev.type, '| activationState =', scene.activationState,
                  '| target 是这个场景 =', ev.target === scene);
    });
  }

  console.log('  --- 场景级 openURL ---');
  scene.openURL('nacre-nonexistent-scheme://test').then((ok) => {
    console.log('✓ scene.openURL 兑现 =', ok, '（同样不会切走 App）');
  });
});
