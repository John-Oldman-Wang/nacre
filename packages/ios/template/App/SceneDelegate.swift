import UIKit

/// Scene lifecycle is forwarded to JS through notifications (see Runtime/NacreRuntime.mm); this
/// class does nothing. Windows and the root page are created by JS; see the handling of
/// sceneconnect in JS/main.js.
///
/// When another app or a link opens this app, the system calls this class's methods (the
/// scene(_:openURLContexts:) family). They don't need to be written here either: at startup the
/// runtime adds them to this class and turns them into the openurl event in JS. If they are
/// implemented here, the runtime calls this implementation first and then forwards.
final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
}
