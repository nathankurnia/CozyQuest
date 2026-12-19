import UIKit
import Capacitor

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // Override point for customization after application launch.
        return true
    }

    func applicationWillResignActive(_ application: UIApplication) {
        // Sent when the application is about to move from active to inactive state. This can occur for certain types of temporary interruptions (such as an incoming phone call or SMS message) or when the user quits the application and it begins the transition to the background state.
        // Use this method to pause ongoing tasks, disable timers, and invalidate graphics rendering callbacks. Games should use this method to pause the game.
    }

    func applicationDidEnterBackground(_ application: UIApplication) {
        // Use this method to release shared resources, save user data, invalidate timers, and store enough application state information to restore your application to its current state in case it is terminated later.
        // If your application supports background execution, this method is called instead of applicationWillTerminate: when the user quits.
    }

    func applicationWillEnterForeground(_ application: UIApplication) {
        // Called as part of the transition from the background to the active state; here you can undo many of the changes made on entering the background.
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
        // Restart any tasks that were paused (or not yet started) while the application was inactive. If the application was previously in the background, optionally refresh the user interface.
    }

    func applicationWillTerminate(_ application: UIApplication) {
        // Called when the application is about to terminate. Save data if appropriate. See also applicationDidEnterBackground:.
    }

    func application(_ app: UIApplication, open url: URL, options: [UIApplication.OpenURLOptionsKey: Any] = [:]) -> Bool {
        // Called when the app was launched with a url. Feel free to add additional processing here,
        // but if you want the App API to support tracking app url opens, make sure to keep this call
        return ApplicationDelegateProxy.shared.application(app, open: url, options: options)
    }

    func application(_ application: UIApplication, continue userActivity: NSUserActivity, restorationHandler: @escaping ([UIUserActivityRestoring]?) -> Void) -> Bool {
        // Called when the app was launched with an activity, including Universal Links.
        // Feel free to add additional processing here, but if you want the App API to support
        // tracking app url opens, make sure to keep this call
        return ApplicationDelegateProxy.shared.application(application, continue: userActivity, restorationHandler: restorationHandler)
    }

}

import AuthenticationServices
import CommonCrypto

final class PlannerBridgeController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(AdminAccessPlugin())
        bridge?.registerPluginInstance(SpotifyAuthPlugin())
    }
}

@objc(AdminAccessPlugin)
final class AdminAccessPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "AdminAccessPlugin"
    let jsName = "AdminAccess"
    let pluginMethods = [CAPPluginMethod(name: "verify", returnType: CAPPluginReturnPromise)]

    @objc func verify(_ call: CAPPluginCall) {
        guard let password = call.getString("password"), password.utf8.count <= 4096,
              let url = Bundle.main.url(forResource: "admin-verifier", withExtension: "json", subdirectory: "public"),
              let data = try? Data(contentsOf: url),
              let config = try? JSONDecoder().decode([String: String].self, from: data),
              let salt = Data(base64Encoded: config["salt"] ?? ""), salt.count == 16,
              let expected = Data(base64Encoded: config["hash"] ?? ""), expected.count == 32 else {
            call.reject("Admin verifier unavailable")
            return
        }
        DispatchQueue.global(qos: .userInitiated).async {
            var key = [UInt8](repeating: 0, count: 32)
            let status = salt.withUnsafeBytes { saltBytes in
                password.withCString { bytes in
                    CCKeyDerivationPBKDF(CCPBKDFAlgorithm(kCCPBKDF2), bytes, password.utf8.count,
                        saltBytes.bindMemory(to: UInt8.self).baseAddress, salt.count,
                        CCPseudoRandomAlgorithm(kCCPRFHmacAlgSHA256), 600000, &key, 32)
                }
            }
            let difference = zip(key, expected).reduce(UInt8(0)) { $0 | ($1.0 ^ $1.1) }
            call.resolve(["valid": status == kCCSuccess && difference == 0])
        }
    }
}

/// Opens the Spotify login in the system sign-in sheet and returns the callback URL.
@objc(SpotifyAuthPlugin)
final class SpotifyAuthPlugin: CAPPlugin, CAPBridgedPlugin, ASWebAuthenticationPresentationContextProviding {
    let identifier = "SpotifyAuthPlugin"
    let jsName = "SpotifyAuth"
    let pluginMethods = [CAPPluginMethod(name: "authorize", returnType: CAPPluginReturnPromise)]
    private var session: ASWebAuthenticationSession?

    @objc func authorize(_ call: CAPPluginCall) {
        guard let query = call.getString("query"),
              let url = URL(string: "https://accounts.spotify.com/authorize?" + query) else {
            call.reject("Invalid request")
            return
        }
        DispatchQueue.main.async {
            let session = ASWebAuthenticationSession(url: url, callbackURLScheme: "com.cozyquest.planner") { [weak self] callback, error in
                self?.session = nil
                if let callback = callback {
                    call.resolve(["url": callback.absoluteString])
                } else if (error as? ASWebAuthenticationSessionError)?.code == .canceledLogin {
                    call.resolve([:])
                } else {
                    call.reject("Spotify login unavailable")
                }
            }
            session.presentationContextProvider = self
            self.session = session
            _ = session.start()
        }
    }

    func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        return bridge?.viewController?.view.window ?? ASPresentationAnchor()
    }
}
