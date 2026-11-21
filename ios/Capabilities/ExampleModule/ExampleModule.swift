// Example native module (@nacrejs/example-module).
//
// It serves two purposes: a template for "how to write your own native module", and the module
// the acceptance tests call (acceptance/src/steps/native-modules.js). So most of its methods hand
// values straight back, fail on purpose, settle on a background thread and so on; a real module
// holds calls into your own SDK.
//
// It is written in Swift and **uses only the runtime's public interface**: after import Nacre it
// touches only NacreModule and NacreModuleProvider (see ios/Runtime/NacreModule.h). That is all a
// third-party module gets too.
//
// Swift has no +load, so registration goes through "the framework's principal class": this
// target's Info.plist has NSPrincipalClass set to NacreExampleModuleProvider (see
// INFOPLIST_KEY_NSPrincipalClass in ios/project.yml), and the runtime finds it the first time JS
// uses application.nativeModules.
import CryptoKit
import Foundation
import Nacre
import UIKit

// @objc(…) fixes the class's name in the ObjC runtime. Without it the name is prefixed with the
// module name (NacreExampleModule.ExampleModuleProvider), and NSPrincipalClass would have to say
// that
@objc(NacreExampleModuleProvider)
final class ExampleModuleProvider: NSObject, NacreModuleProvider {
  static func nacreModules() -> [NacreModule] {
    // The second one deliberately uses the same name: it fails to register, the runtime prints a
    // warning, and the one registered first is unaffected (the acceptance tests watch for this).
    // A real module wouldn't do this
    let duplicate = NacreModule(name: "example")
    duplicate.addMethod("shadow") { _ in "from the duplicate" }
    return [makeExampleModule(), duplicate]
  }
}

/// What type a value from JS has on the native side. Booleans and numbers are both NSNumber;
/// tell them apart with isBoolean
private func typeName(_ value: Any?) -> String {
  guard let value = value, !(value is NSNull) else { return "null" }
  if value is String { return "string" }
  if value is Data { return "bytes" }
  if value is [Any] { return "array" }
  if value is [String: Any] { return "object" }
  if value is NSNumber { return NacreModule.isBoolean(value) ? "boolean" : "number" }
  return "unknown"
}

/// A number from JS. Booleans don't count
private func number(_ value: Any?) -> Double? {
  guard let value = value as? NSNumber, !NacreModule.isBoolean(value) else { return nil }
  return value.doubleValue
}

/// Byte i is the low 8 bits of i
private func patternBytes(_ count: Int) -> Data {
  return Data((0..<max(count, 0)).map { UInt8($0 & 0xff) })
}

/// Data the module keeps for itself; the same object is handed out every time. NSData rather
/// than Data on purpose: copying an immutable NSData gives back the object itself, which the
/// acceptance tests rely on to check "whether what JS gets is an independent copy"
private let cachedBytes = NSData(data: patternBytes(64))

/// Makes an error from the arguments: name, message, and code if the third argument is a number
private func makeError(_ args: [Any]) -> NSError {
  let name = args.first as? String ?? "Error"
  let message = args.count > 1 ? (args[1] as? String ?? "") : ""
  if args.count > 2, let code = number(args[2]) {
    return NacreModule.error(name: name, message: message, code: Int(code)) as NSError
  }
  return NacreModule.error(name: name, message: message) as NSError
}

private let background = DispatchQueue(label: "example-module.background", qos: .utility)

private func makeExampleModule() -> NacreModule {
  let module = NacreModule(name: "example")

  // ---- Events: declare them first, then they can be sent ----
  module.addEvent("tick")
  module.addEvent("data")

  // ---- Synchronous methods ----
  // Handlers are called on the main thread, and the return value goes to JS on the spot. Returning
  // nil gives null

  module.addMethod("echo") { args in args.first }
  module.addMethod("echoAll") { args in args }
  module.addMethod("argumentCount") { args in args.count }
  module.addMethod("typeOf") { args in typeName(args.first) }
  module.addMethod("isMainThread") { _ in Thread.isMainThread }

  // Posts the system memory warning notification once, the same as Simulate Memory Warning in the
  // simulator menu. The acceptance tests use it to test "after a memory warning the runtime has V8
  // reclaim memory": this notification can't be triggered from the command line. A real module
  // wouldn't have such a method
  module.addMethod("simulateMemoryWarning") { _ in
    NotificationCenter.default.post(name: UIApplication.didReceiveMemoryWarningNotification,
                                    object: UIApplication.shared)
    return nil
  }

  module.addMethod("add") { args in
    // Wrong arguments are an error: return an NSError, and call() on the JS side throws it
    guard args.count == 2, let a = number(args[0]), let b = number(args[1]) else {
      return NacreModule.error(name: "TypeError", message: "add needs two numbers")
    }
    return a + b
  }

  // Binary: a JS ArrayBuffer arrives here as Data, and Data handed back arrives in JS as an
  // ArrayBuffer
  module.addMethod("bytes") { args in patternBytes(Int(number(args.first) ?? 0)) }
  // Byte i of the data the module keeps (for the acceptance tests: to see whether JS changed it)
  module.addMethod("cachedByte") { args in
    let index = Int(number(args.first) ?? 0)
    guard index >= 0, index < cachedBytes.length else {
      return NacreModule.error(name: "RangeError", message: "cachedByte index out of range")
    }
    return Int(cachedBytes.bytes.load(fromByteOffset: index, as: UInt8.self))
  }
  module.addMethod("sha256") { args in
    guard let data = args.first as? Data else {
      return NacreModule.error(name: "TypeError", message: "sha256 needs binary data")
    }
    return Data(SHA256.hash(data: data))
  }

  module.addMethod("fail") { args in makeError(args) }
  // An NSError from elsewhere (the kind a third-party SDK gives) can be returned as is; code and
  // domain both reach JS
  module.addMethod("failWithNSError") { _ in
    NSError(domain: NSCocoaErrorDomain, code: 260,
            userInfo: [NSLocalizedDescriptionKey: "no such file"])
  }
  // A value that can't cross the bridge: the JS side gets a TypeError; it isn't quietly replaced
  // with something else
  module.addMethod("unsupported") { _ in Date() }
  module.addMethod("nonFinite") { _ in Double.nan }

  // Sends an event. The first argument is the event name, the second the data it carries
  module.addMethod("emit") { [unowned module] args in
    guard let type = args.first as? String else {
      return NacreModule.error(name: "TypeError", message: "emit needs an event type")
    }
    module.emit(type, detail: args.count > 1 ? args[1] : nil)
    return nil
  }
  module.addMethod("emitUnsupported") { [unowned module] args in
    module.emit(args.first as? String ?? "tick", detail: ["when": Date()])
    return nil
  }

  // ---- Async methods ----
  // Handlers are also called on the main thread. resolve / reject can be called on any thread, once

  module.addAsyncMethod("echoAsync") { args, resolve, _ in resolve(args.first) }

  // Dispatch slow work to the background yourself. "Wait a moment" stands in for it here
  module.addAsyncMethod("echoLater") { args, resolve, _ in
    let value = args.first
    let delay = (number(args.count > 1 ? args[1] : nil) ?? 0) / 1000
    background.asyncAfter(deadline: .now() + delay) { resolve(value) }
  }

  // Asks a gesture recognizer's delegate the way UIKit does: whether to begin
  // (gestureRecognizerShouldBegin:), and, given a second tag, whether it can recognize
  // simultaneously with the recognizer there. The recognizer is the first one on that view; when the
  // view is a scroll view, its built-in pan gesture. Without a delegate, follows UIKit's defaults:
  // begin, not simultaneous.
  // Resolves with { shouldBegin, simultaneous } (simultaneous is null without a second tag); null
  // when the view or recognizer isn't found. Real touches need a finger. A real module wouldn't
  // have such a method
  module.addMethod("simulateGestureAsk") { args in
    let window = UIApplication.shared.connectedScenes
      .compactMap { $0 as? UIWindowScene }
      .flatMap { $0.windows }
      .first { $0.isKeyWindow }
    func recognizer(_ value: Any?) -> UIGestureRecognizer? {
      guard let tag = number(value), let view = window?.viewWithTag(Int(tag)) else { return nil }
      if let scroll = view as? UIScrollView { return scroll.panGestureRecognizer }
      return view.gestureRecognizers?.first
    }
    guard let a = recognizer(args.first) else { return nil }
    let shouldBegin = a.delegate?.gestureRecognizerShouldBegin?(a) ?? true
    var simultaneous: Any = NSNull()
    if args.count > 1, let b = recognizer(args[1]) {
      simultaneous = a.delegate?.gestureRecognizer?(a, shouldRecognizeSimultaneouslyWith: b) ?? false
    }
    return ["shouldBegin": shouldBegin, "simultaneous": simultaneous]
  }

  // Calls the delegate's scrollViewWillEndDragging:withVelocity:targetContentOffset: the way UIKit
  // does when the finger leaves a scroll view. Arguments: the scroll view's tag, velocity x / y
  // (pt/ms), the stopping point x / y the system computed. Resolves with the stopping point after
  // the delegate's changes { x, y }; null when there is no scroll view with this tag. A real drag
  // needs a finger; automated acceptance runs rely on this. A real module wouldn't have such a method
  module.addMethod("simulateDragEnd") { args in
    guard args.count == 5, let tag = number(args[0]), let vx = number(args[1]),
          let vy = number(args[2]), let tx = number(args[3]), let ty = number(args[4]) else {
      return NacreModule.error(name: "TypeError", message: "simulateDragEnd needs tag, vx, vy, x, y")
    }
    let window = UIApplication.shared.connectedScenes
      .compactMap { $0 as? UIWindowScene }
      .flatMap { $0.windows }
      .first { $0.isKeyWindow }
    guard let scroll = window?.viewWithTag(Int(tag)) as? UIScrollView else { return nil }
    var target = CGPoint(x: tx, y: ty)
    scroll.delegate?.scrollViewWillEndDragging?(scroll, withVelocity: CGPoint(x: vx, y: vy),
                                                targetContentOffset: &target)
    return ["x": target.x, "y": target.y]
  }

  // Sets marked text on the text field currently being edited, the way an input method does: a
  // string means setMarkedText:selectedRange: (cursor at the end of it), null means unmarkText
  // (the candidate is chosen, composition ends and the text stays). A real input method needs a
  // real keyboard; automated acceptance runs rely on this.
  // An error when no text field is being edited. A real module wouldn't have such a method
  module.addMethod("simulateMarkedText") { args in
    let window = UIApplication.shared.connectedScenes
      .compactMap { $0 as? UIWindowScene }
      .flatMap { $0.windows }
      .first { $0.isKeyWindow }
    func editing(in view: UIView?) -> (UIResponder & UITextInput)? {
      guard let view = view else { return nil }
      if view.isFirstResponder, let input = view as? (UIResponder & UITextInput) { return input }
      for sub in view.subviews { if let found = editing(in: sub) { return found } }
      return nil
    }
    guard let input = editing(in: window) else {
      return NacreModule.error(name: "Error", message: "no text input is being edited")
    }
    if let text = args.first as? String {
      input.setMarkedText(text, selectedRange: NSRange(location: (text as NSString).length, length: 0))
    } else {
      input.unmarkText()
    }
    return nil
  }

  // Walks through UIKit's sequence for "the user drags a sheet down to dismiss it": call the
  // sheet's presentation delegate presentationControllerWillDismiss:, dismiss it (without
  // animation), then call presentationControllerDidDismiss:. A real drag needs a finger; automated
  // acceptance runs rely on this.
  // Resolves with the class name of the dismissed page; null when no page is presented. A real
  // module wouldn't have such a method
  module.addAsyncMethod("simulateSheetSwipeDown") { _, resolve, _ in
    let window = UIApplication.shared.connectedScenes
      .compactMap { $0 as? UIWindowScene }
      .flatMap { $0.windows }
      .first { $0.isKeyWindow }
    var top = window?.rootViewController
    while let next = top?.presentedViewController { top = next }
    guard let page = top, let presenter = page.presentingViewController else {
      resolve(nil)
      return
    }
    let controller = page.presentationController
    let delegate = controller?.delegate
    if let controller = controller {
      delegate?.presentationControllerWillDismiss?(controller)
    }
    presenter.dismiss(animated: false) {
      if let controller = controller {
        delegate?.presentationControllerDidDismiss?(controller)
      }
      resolve(NSStringFromClass(type(of: page)))
    }
  }

  module.addAsyncMethod("threads") { _, resolve, _ in
    let handlerOnMain = Thread.isMainThread
    background.async {
      resolve(["handlerOnMain": handlerOnMain, "settledOnMain": Thread.isMainThread])
    }
  }

  module.addAsyncMethod("failLater") { args, _, reject in
    let error = makeError(args)
    background.asyncAfter(deadline: .now() + 0.01) { reject(error) }
  }

  module.addAsyncMethod("bytesAsync") { args, resolve, _ in
    let count = Int(number(args.first) ?? 0)
    background.async { resolve(patternBytes(count)) }
  }
  // Returns the same NSData object every time
  module.addAsyncMethod("cachedBytesAsync") { _, resolve, _ in resolve(cachedBytes) }
  module.addAsyncMethod("nestedBytesAsync") { _, resolve, _ in
    resolve(["head": Data([1, 2, 3]), "list": [Data([4]), "x"]] as [String: Any])
  }

  // The four below are deliberately wrong, to test how the runtime copes
  module.addAsyncMethod("settleTwice") { args, resolve, _ in
    resolve(args.first)
    resolve(args.count > 1 ? args[1] : nil)   // Ignored the second time; the runtime prints a warning
  }
  module.addAsyncMethod("resolveThenReject") { args, resolve, reject in
    resolve(args.first)
    reject(NacreModule.error(name: "Late", message: "ignored"))
  }
  // Neither callback was called: when they are released, the runtime rejects the Promise
  module.addAsyncMethod("drop") { _, _, _ in }
  module.addAsyncMethod("unsupportedAsync") { _, resolve, _ in resolve(Date()) }

  // Sends an event from a background thread, then settles
  module.addAsyncMethod("emitLater") { [unowned module] args, resolve, _ in
    let type = args.first as? String ?? "tick"
    let detail: Any? = args.count > 1 ? args[1] : nil
    let delay = (number(args.count > 2 ? args[2] : nil) ?? 0) / 1000
    background.asyncAfter(deadline: .now() + delay) {
      module.emit(type, detail: detail)
      resolve(nil)
    }
  }

  return module
}
