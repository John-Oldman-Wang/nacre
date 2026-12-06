// Taking photos: UIImagePickerController from @nacrejs/camera, camera source only.
//
// The unified acceptance suite runs on the simulator. Measured (iPhone Air simulator, iOS 27.2):
// isSourceTypeAvailable('camera') is true, while isCameraDeviceAvailable is false for both the
// front and rear cameras: "the camera source is available" and "there is a camera" are two
// different things, so the two are not asserted to be equal.
//
// So there are three layers:
//   1. Hardware-independent (class methods returning booleans, defaults, reads and writes, what
//      invalid writes throw): run synchronously
//   2. Two branches on "is the camera source available": if it is, check the properties that apply
//      once the source is switched to the camera; if not, check that sourceType = 'camera' is
//      refused. The branch not taken logs an "unverified" line
//   3. Really presenting the camera UI and taking a photo: three buttons in the panel, for a person
//      to tap. Photos can only be taken on a real device with a camera; what is presented when the
//      source is available but there is no camera has not been verified

import { collectGarbage, customEventWorks, enumIgnored, ENUM_IGNORED } from '../support.js';
import { panelRow, systemPanel } from './pasteboard.js';

/** @param {import("../main.js").StepContext} ctx */
export function stepCamera(ctx) {
  const { assert, vc } = ctx;

  console.log('--- 拍照（@nacrejs/camera）---');

  /**
   * Asserts that a piece of code throws a TypeError whose message contains the given text.
   *
   * @param {string} label
   * @param {() => unknown} fn
   * @param {string} needle
   */
  const rejects = (label, fn, needle) => {
    try {
      fn();
      console.log('  ✗ ' + label + '：居然通过了');
    } catch (err) {
      const message = String(/** @type {Error} */ (err).message);
      const passed = err instanceof TypeError && message.includes(needle);
      console.log((passed ? '  ✓ ' : '  ✗ ') + label + '：' + message +
                  (passed ? '' : '（期望是 TypeError，并且提到 ' + needle + '）'));
    }
  };

  // ===== The class exists only when this package is installed =====
  assert('装了 @nacrejs/camera：全局有 UIImagePickerController',
         typeof UIImagePickerController, 'function');
  {
    class Mine extends UIImagePickerController {}
    const mine = new Mine();
    assert('能继承：子类 new 出来是 UIImagePickerController',
           mine instanceof UIImagePickerController && mine instanceof Mine, true);
  }

  // ===== Class methods: what this device can do =====
  // "Is the camera source available". It is not the same as "there is a camera"; see the top of the
  // file
  const sourceAvailable = UIImagePickerController.isSourceTypeAvailable('camera');
  assert('isSourceTypeAvailable("camera") 是布尔', typeof sourceAvailable, 'boolean');
  // This package doesn't support the other two sources (see the sourceType writes below), but
  // whether they exist is a fact and is answered as is
  assert('isSourceTypeAvailable("photoLibrary") 是布尔',
         typeof UIImagePickerController.isSourceTypeAvailable('photoLibrary'), 'boolean');
  assert('isSourceTypeAvailable("savedPhotosAlbum") 是布尔',
         typeof UIImagePickerController.isSourceTypeAvailable('savedPhotosAlbum'), 'boolean');
  rejects('isSourceTypeAvailable：不认识的来源',
          // @ts-expect-error no such source
          () => UIImagePickerController.isSourceTypeAvailable('video'),
          'expected one of');
  rejects('isSourceTypeAvailable：没给参数',
          // @ts-expect-error missing argument
          () => UIImagePickerController.isSourceTypeAvailable(),
          'expected one of');

  const hasRear = UIImagePickerController.isCameraDeviceAvailable('rear');
  const hasFront = UIImagePickerController.isCameraDeviceAvailable('front');
  assert('isCameraDeviceAvailable("rear") 是布尔', typeof hasRear, 'boolean');
  assert('isCameraDeviceAvailable("front") 是布尔', typeof hasFront, 'boolean');
  rejects('isCameraDeviceAvailable：不认识的摄像头',
          // @ts-expect-error the rear camera is called rear
          () => UIImagePickerController.isCameraDeviceAvailable('back'),
          'expected one of');

  assert('isFlashAvailableForCameraDevice("rear") 是布尔',
         typeof UIImagePickerController.isFlashAvailableForCameraDevice('rear'), 'boolean');
  assert('isFlashAvailableForCameraDevice("front") 是布尔',
         typeof UIImagePickerController.isFlashAvailableForCameraDevice('front'), 'boolean');
  rejects('isFlashAvailableForCameraDevice：不认识的摄像头',
          // @ts-expect-error requires rear or front
          () => UIImagePickerController.isFlashAvailableForCameraDevice(0),
          'expected one of');
  // Only logged; how they relate isn't asserted: on the simulator the source is available while
  // neither camera is
  console.log('  实测：这台设备 camera 来源 = ' + sourceAvailable + '，rear = ' + hasRear +
              '，front = ' + hasFront + '，后置闪光灯 = ' +
              UIImagePickerController.isFlashAvailableForCameraDevice('rear') +
              '，前置闪光灯 = ' +
              UIImagePickerController.isFlashAvailableForCameraDevice('front'));

  // ===== Construction and defaults =====
  const picker = new UIImagePickerController();
  assert('new 出来的是 UIImagePickerController', picker instanceof UIImagePickerController, true);
  assert('它是页面（UIViewController）', picker instanceof UIViewController, true);
  // In ObjC it inherits from UINavigationController, but that navigation stack is private to the
  // system and must not be touched. JS doesn't get the navigation controller's members
  assert('它不是 JS 里的 UINavigationController', picker instanceof UINavigationController, false);
  assert('没有导航栈的成员', 'pushViewController' in picker, false);
  // The second one is kept for later. Only two are created: this page isn't cheap to build, and the
  // step's synchronous part shouldn't be too heavy
  const idle = new UIImagePickerController();
  assert('每次 new 是新的对象', idle !== picker, true);
  // Header: default value is UIImagePickerControllerSourceTypePhotoLibrary
  assert('sourceType 默认是 photoLibrary（系统的默认值，照实给）', picker.sourceType, 'photoLibrary');
  assert('allowsEditing 默认 false', picker.allowsEditing, false);

  picker.allowsEditing = true;
  assert('allowsEditing 写得进去', picker.allowsEditing, true);
  // @ts-expect-error the type is boolean; at runtime it's converted per Web IDL
  picker.allowsEditing = 0;
  assert('allowsEditing = 0 转成 false', picker.allowsEditing, false);
  // @ts-expect-error the type is boolean; a non-empty string is truthy
  picker.allowsEditing = 'false';
  assert('allowsEditing = "false" 转成 true（和 Web 一致）', picker.allowsEditing, true);
  picker.allowsEditing = false;

  // ===== sourceType: only 'camera' is accepted =====
  rejects('sourceType = "photoLibrary" 被拒，指到 @nacrejs/photos',
          // @ts-expect-error this package only takes photos
          () => { picker.sourceType = 'photoLibrary'; },
          '@nacrejs/photos');
  rejects('sourceType = "savedPhotosAlbum" 被拒，指到 @nacrejs/photos',
          // @ts-expect-error this package only takes photos
          () => { picker.sourceType = 'savedPhotosAlbum'; },
          '@nacrejs/photos');
  assert('sourceType：不认识的值：不抛、值不变', enumIgnored(() => {
    // @ts-expect-error no such source
    picker.sourceType = 'video';
  }, () => picker.sourceType), ENUM_IGNORED);
  assert('sourceType：给数字：不抛、值不变', enumIgnored(() => {
    // @ts-expect-error enums are strings
    picker.sourceType = 1;
  }, () => picker.sourceType), ENUM_IGNORED);
  assert('sourceType：给 null：不抛、值不变', enumIgnored(() => {
    // @ts-expect-error enums are strings
    picker.sourceType = null;
  }, () => picker.sourceType), ENUM_IGNORED);
  assert('被拒之后 sourceType 没变', picker.sourceType, 'photoLibrary');

  // ===== Camera properties: all throw when the source isn't the camera =====
  //
  // Header: camera additions available only if sourceType is
  // UIImagePickerControllerSourceTypeCamera. Both reads and writes are refused here
  rejects('来源不是相机：读 cameraDevice 抛', () => idle.cameraDevice, 'sourceType');
  rejects('来源不是相机：写 cameraDevice 抛', () => { idle.cameraDevice = 'front'; }, 'sourceType');
  rejects('来源不是相机：读 cameraFlashMode 抛', () => idle.cameraFlashMode, 'sourceType');
  rejects('来源不是相机：写 cameraFlashMode 抛', () => { idle.cameraFlashMode = 'off'; }, 'sourceType');

  // ===== Is the camera source available: two paths =====
  if (!sourceAvailable) {
    rejects('来源不可用：sourceType = "camera" 是能 catch 的 TypeError',
            () => { picker.sourceType = 'camera'; },
            'not available');
    assert('来源不可用：被拒之后 sourceType 没变', picker.sourceType, 'photoLibrary');
    rejects('来源不可用：再写一次还是被拒', () => { picker.sourceType = 'camera'; }, 'not available');
    console.log('  ! 这台设备上相机这种来源不可用：来源切到相机之后的默认值、' +
                'cameraDevice / cameraFlashMode 的读写这一组未验证');
  } else {
    console.log('  ! 这台设备上相机这种来源可用：「来源不可用时 sourceType = "camera" ' +
                '抛 TypeError」这一条未验证');
    picker.sourceType = 'camera';
    assert('来源可用：sourceType 写得进去', picker.sourceType, 'camera');
    picker.sourceType = 'camera';
    assert('来源可用：重复写 camera 不抛', picker.sourceType, 'camera');
    rejects('来源是相机：photoLibrary 还是被拒',
            // @ts-expect-error this package only takes photos
            () => { picker.sourceType = 'photoLibrary'; },
            '@nacrejs/photos');
    assert('来源是相机：被拒之后还是 camera', picker.sourceType, 'camera');

    // Header: default is UIImagePickerControllerCameraDeviceRear / FlashModeAuto. On the simulator
    // neither camera is available, and it still reads rear (measured)
    assert('来源是相机：cameraDevice 默认 rear', picker.cameraDevice, 'rear');
    assert('来源是相机：cameraFlashMode 默认 auto', picker.cameraFlashMode, 'auto');
    for (const mode of /** @type {const} */ (['off', 'on', 'auto'])) {
      picker.cameraFlashMode = mode;
      assert('来源是相机：cameraFlashMode = ' + mode + ' 读得回来', picker.cameraFlashMode, mode);
    }
    assert('来源是相机：不认识的闪光灯模式：不抛、值不变', enumIgnored(() => {
      // @ts-expect-error no such mode
      picker.cameraFlashMode = 'torch';
    }, () => picker.cameraFlashMode), ENUM_IGNORED);
    assert('来源是相机：被拒之后闪光灯模式没变', picker.cameraFlashMode, 'auto');
    assert('来源是相机：不认识的摄像头：不抛、值不变', enumIgnored(() => {
      // @ts-expect-error the rear camera is called rear
      picker.cameraDevice = 'back';
    }, () => picker.cameraDevice), ENUM_IGNORED);
    // Check each of the two cameras: if present, it can be written and read back; if not, it is
    // refused and the value stays. front first, then rear, so with a rear camera it ends on rear
    for (const [device, available] of /** @type {const} */ ([['front', hasFront], ['rear', hasRear]])) {
      if (available) {
        picker.cameraDevice = device;
        assert('来源是相机：cameraDevice = ' + device + ' 读得回来', picker.cameraDevice, device);
      } else {
        const before = picker.cameraDevice;
        rejects('来源是相机但没有 ' + device + ' 摄像头：cameraDevice = ' + device + ' 被拒',
                () => { picker.cameraDevice = device; },
                'not available');
        assert('被拒之后 cameraDevice 没变', picker.cameraDevice, before);
      }
    }
  }

  // ===== Events =====
  let cancels = 0;
  const onCancel = () => { cancels += 1; };
  const onFinish = () => {};
  picker.addEventListener('pick', onFinish);
  picker.addEventListener('cancel', onCancel);
  console.log('  ✓ pick 和 cancel 都订得上');
  // dispatchEvent has EventTarget semantics: it dispatches only to JS listeners and doesn't touch
  // native
  picker.dispatchEvent(new Event('cancel'));
  assert('自己 dispatchEvent 的 cancel 到得了监听器', cancels, 1);
  picker.removeEventListener('pick', onFinish);
  picker.removeEventListener('cancel', onCancel);
  picker.dispatchEvent(new Event('cancel'));
  assert('移走监听器之后不再收到', cancels, 1);

  assert('不认识的事件名当自定义事件', customEventWorks(picker, 'not-a-real-event'), '收到一次');
  assert('同一个不认识的名字再来一遍，还是当自定义事件', customEventWorks(picker, 'not-a-real-event'), '收到一次');
  // The page's three dismissal events mean "the user dragged the modal page away". Whether the
  // camera UI closes is decided by the listener (see cancel), so these three are not provided
  for (const type of /** @type {const} */ (['beforedismiss', 'dismiss', 'dismissattempt'])) {
    assert('拍照界面上 ' + type + ' 当自定义事件', customEventWorks(picker, type), '收到一次');
  }
  // In ObjC it is a navigation controller, but the navigation events can't be provided: those two
  // events would take the delegate, and the photo result comes from the delegate
  for (const type of /** @type {const} */ (['beforeshow', 'show'])) {
    assert('拍照界面上 ' + type + ' 当自定义事件', customEventWorks(picker, type), '收到一次');
  }
  // The four page appear/disappear events can be subscribed as usual
  picker.addEventListener('appear', onFinish);
  picker.removeEventListener('appear', onFinish);
  console.log('  ✓ 页面的 appear 照常订得上');

  // ===== A row of buttons left for real touches =====
  //
  // On a real device with a camera, tapping gives a result: the camera UI comes up, take a photo,
  // tap "Use Photo" or "Cancel", and the terminal prints what the event carries.
  //
  // When the source is available but there is no camera (measured: the simulator is like this) it
  // is presented anyway: what comes up, and whether it throws, has not been verified; tapping this
  // button is the verification. An exception the system throws synchronously during presentation
  // rejects present's Promise (the core entry point guards against it), and it is printed below
  const reclaimed = new FinalizationRegistry((/** @type {{ gone: boolean }} */ token) => {
    token.gone = true;
  });
  /** @param {{ gone: boolean }} token */
  const checkReclaimed = (token) => {
    collectGarbage().then((ran) => {
      console.log(!ran ? '  ! 真实触摸：GC 没跑到，拍照界面的包装有没有被回收这一条未验证'
        : token.gone ? '  ✓ 真实触摸：拍照界面关掉之后，它的包装被回收了'
          : '  ✗ 真实触摸：拍照界面关掉之后，它的包装还没被回收');
    });
  };
  /** @param {UIImage | null} image */
  const describe = (image) =>
    image === null ? 'null'
      : image.size.width + ' × ' + image.size.height + ' pt，scale = ' + image.scale;

  /**
   * @param {string} what
   * @param {(picker: UIImagePickerController) => void} configure
   */
  const shoot = (what, configure) => () => {
    if (!UIImagePickerController.isSourceTypeAvailable('camera')) {
      console.log('  ! 真实触摸：这台设备上相机这种来源不可用，「' + what + '」弹不出来');
      return;
    }
    if (!UIImagePickerController.isCameraDeviceAvailable('rear') &&
        !UIImagePickerController.isCameraDeviceAvailable('front')) {
      console.log('  ! 真实触摸：相机这种来源可用，但两个摄像头都不可用（模拟器上实测如此）。' +
                  '「' + what + '」照样去弹，弹出来是什么没有验证过，看下面打出什么');
    }
    // Each tap creates a new one: the camera UI is discarded after use, not reused
    const camera = new UIImagePickerController();
    camera.sourceType = 'camera';
    try {
      configure(camera);
    } catch (err) {
      console.log('  ! 真实触摸：「' + what + '」配置时被拒：' + /** @type {Error} */ (err).message);
      return;
    }
    const token = { gone: false };
    reclaimed.register(camera, token);
    const close = () => {
      camera.dismissViewController({ animated: true }).then(() => {
        console.log('  ✓ 真实触摸：拍照界面关掉了，presentedViewController = ' +
                    vc.presentedViewController);
        checkReclaimed(token);
      });
    };
    camera.addEventListener('pick', (e) => {
      const shot = /** @type {UIImagePickerControllerMediaEvent} */ (e);
      console.log('  ✓ 真实触摸：「' + what + '」拍到了，e.target 是这个界面 = ' +
                  (e.target === camera) +
                  '，originalImage 是 UIImage = ' + (shot.originalImage instanceof UIImage) +
                  '（' + describe(shot.originalImage) + '）' +
                  '，editedImage = ' + describe(shot.editedImage) +
                  '，cropRect = ' + (shot.cropRect === null ? 'null'
                    : shot.cropRect.x + ', ' + shot.cropRect.y + ', ' +
                      shot.cropRect.width + ' × ' + shot.cropRect.height) +
                  '，cropRect 是 CGRect = ' + (shot.cropRect instanceof CGRect));
      close();
    });
    camera.addEventListener('cancel', (e) => {
      console.log('  ✓ 真实触摸：「' + what + '」点了取消，e.target 是这个界面 = ' +
                  (e.target === camera));
      close();
    });
    vc.presentViewController(camera, { animated: true }).then((shown) => {
      console.log('  ✓ 真实触摸：「' + what + '」弹出来了 = ' + shown +
                  '，modalPresentationStyle = ' + camera.modalPresentationStyle +
                  '，cameraDevice = ' + camera.cameraDevice +
                  '，cameraFlashMode = ' + camera.cameraFlashMode);
    }, (err) => {
      console.log('  ✗ 真实触摸：「' + what + '」没弹出来：' + err.message);
    });
  };
  panelRow(systemPanel(ctx), [
    ['拍照', shoot('拍照', () => {})],
    ['拍照并裁剪', shoot('拍照并裁剪', (camera) => { camera.allowsEditing = true; })],
    ['前置拍照', shoot('前置拍照', (camera) => {
      camera.cameraDevice = 'front';
      camera.cameraFlashMode = 'off';
    })],
  ]);
  console.log('  ✓ 面板里多了一排按钮：拍照 / 拍照并裁剪 / 前置拍照（要人点）');
}
