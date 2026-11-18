// Roots of the inheritance chain: NSObject / UIResponder / UIScene
//
// This is one part of the built-in script: the whole file is a single function expression. The
// runtime compiles and runs the parts in file-name order, then calls each resulting function once
// with the shared ctx.
(function (ctx) {
  'use strict';

  const {
    EventTarget,
    defineNativeClass,
    finalCheck,
    nativeCall,
    nativeGet,
    shellOnly,
  } = ctx;

  const NSObject = defineNativeClass('NSObject', class NSObject extends EventTarget {
    constructor() {
      // Every native class's constructor chain passes through here, so "no subclassing" is enforced
      // at this one spot
      finalCheck(new.target);
      shellOnly(new.target, NSObject, 'NSObject');
      super();
    }
  });
  // In ObjC, UIResponder is defined as "an object that can receive events", which matches
  // EventTarget's meaning.
  const UIResponder = defineNativeClass('UIResponder', class UIResponder extends NSObject {
    constructor() { shellOnly(new.target, UIResponder, 'UIResponder'); super(); }

    // ---- first responder ----
    // Whether a text field brings up the keyboard depends on this. The return value says whether it
    // succeeded: the system may refuse, for example when the view isn't on screen yet, so don't
    // ignore it
    becomeFirstResponder() { return nativeCall(this, 'becomeFirstResponder', []); }
    resignFirstResponder() { return nativeCall(this, 'resignFirstResponder', []); }
    get isFirstResponder() { return nativeGet(this, 'isFirstResponder'); }
    get canBecomeFirstResponder() { return nativeGet(this, 'canBecomeFirstResponder'); }
  });
  const UIScene = defineNativeClass('UIScene', class UIScene extends UIResponder {
    constructor() { shellOnly(new.target, UIScene, 'UIScene'); super(); }
  });
  // Layers. Every UIView has one behind it (view.layer), and the layer is what actually draws.
  //
  // You can also create one yourself and attach it (new CALayer() + addSublayer); gradients, shapes
  // and charts are done that way. **Sublayers don't take part in Auto Layout**: on iOS, CALayer's
  // autoresizingMask and layoutManager are marked API_UNAVAILABLE(ios), and constraints only apply
  // to views, so you set a sublayer's frame yourself, and set it again when the view's size
  // changes. See docs/api/ca-layer.md.
  //
  // Names like frame / bounds / opacity / isHidden also exist on UIView. For the view's own layer
  // use the view's version (the view is what takes part in layout); a standalone sublayer has no
  // view counterpart, so only the ones here apply.
  // Paths. They only describe shape, not how it is drawn; drawing is CAShapeLayer's job.
  //
  // Angles are always in **radians**, and UIKit's y axis points down: 0 radians is straight to the
  // right, and increasing angles go **clockwise**, opposite to the direction in math class.
  //
  // There is no -fill / -stroke / -addClip, nor the path's own lineWidth / lineCapStyle /
  // lineJoinStyle / miterLimit / flatness: they only serve those two drawing methods, and drawing
  // needs a current CGContext (= overriding drawRect:, which doesn't exist yet). When a path is
  // drawn on a CAShapeLayer, the **layer's** properties of the same names apply.

})
