import UIKit
import Nacre

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    /// The whole app shares one Nacre runtime
    let runtime = NacreRuntime()

    func application(
        _ application: UIApplication,
        didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
    ) -> Bool {
        // App launch -> initialize V8 -> prepare the global object -> load and run JS (all on the
        // JS thread)
        if let scripts = Bundle.main.url(forResource: "JS", withExtension: nil) {
            runtime.start(withScriptsDirectory: scripts)
        } else {
            print("[nacre] JS directory not found in app bundle")
        }
        return true
    }

    func application(
        _ application: UIApplication,
        configurationForConnecting connectingSceneSession: UISceneSession,
        options: UIScene.ConnectionOptions
    ) -> UISceneConfiguration {
        UISceneConfiguration(name: "Default Configuration", sessionRole: connectingSceneSession.role)
    }
}
