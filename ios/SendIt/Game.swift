import AuthenticationServices
import Photos
import SafariServices
import WebKit

/// The game: one page packed into the app by web/bundle.py, opened at the website's own address without asking the network for it.
/// That keeps sign-in, share links, saved progress and group flights the same as on the website.
@MainActor
final class Game: NSObject, ObservableObject {
    static let site = URL(string: "https://senditppg.com/")!
    /// Links to the game's first address were shared before it moved. They still open the app.
    static let linkHosts = ["senditppg.com", "send-it.coverstreet.workers.dev"]
    static let scheme = "sendit"
    /// Where Google sign-in comes back to. Supabase has to list it under Authentication > URL Configuration > Redirect URLs.
    static let signedIn = "sendit://signed-in"

    let view = UIView()
    private let web: WKWebView
    private let cover = UIView()
    private let haptics = Haptics()
    private var opening = false
    private var ready = false
    private var current: WKNavigation?
    private var tries = 0
    private var address = Game.site
    private var signIn: ASWebAuthenticationSession?
    private var downloads: [ObjectIdentifier: URL] = [:]

    override init() {
        let setup = WKWebViewConfiguration()
        setup.allowsInlineMediaPlayback = true
        setup.mediaTypesRequiringUserActionForPlayback = []
        web = WKWebView(frame: .zero, configuration: setup)
        super.init()

        setup.userContentController.add(Ear(self), name: "app")
        web.navigationDelegate = self
        web.uiDelegate = self
        web.isOpaque = false
        web.scrollView.isScrollEnabled = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.allowsLinkPreview = false
        #if DEBUG
        web.isInspectable = true
        #endif

        let sky = UIColor(named: "Launch")
        view.backgroundColor = sky
        web.backgroundColor = sky
        cover.backgroundColor = sky
        for (i, part) in [web, cover].enumerated() {
            part.frame = view.bounds
            part.autoresizingMask = [.flexibleWidth, .flexibleHeight]
            view.insertSubview(part, at: i)
        }
        open(Self.site)
    }

    // MARK: Opening the page

    /// Opens the game as if `url` had been loaded from the website.
    private func open(_ url: URL) {
        guard let file = Bundle.main.url(forResource: "game", withExtension: "html"), let html = try? String(contentsOf: file, encoding: .utf8) else {
            fatalError("game.html is missing. The build step that runs web/bundle.py makes it.")
        }
        let scripts = web.configuration.userContentController
        scripts.removeAllUserScripts()
        let app: [String: Any] = ["version": Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "", "saved": Saved.read()]
        let json = (try? JSONSerialization.data(withJSONObject: app)).flatMap { String(data: $0, encoding: .utf8) } ?? "{}"
        #if DEBUG
        scripts.addUserScript(WKUserScript(source: "addEventListener('error', e => webkit.messageHandlers.app.postMessage({ what: 'wrong', text: `${e.message} ${e.lineno}:${e.colno}` }))", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        #endif
        scripts.addUserScript(WKUserScript(source: "globalThis.APP = \(json);\n" + script("before"), injectionTime: .atDocumentStart, forMainFrameOnly: true))
        scripts.addUserScript(WKUserScript(source: script("after"), injectionTime: .atDocumentEnd, forMainFrameOnly: true))
        opening = true
        ready = false
        address = url
        note("open \(url.path)")
        current = web.loadSimulatedRequest(URLRequest(url: url), responseHTML: html)
    }

    /// A load can be cut off partway, and then the page never says it's ready and only the sky shows. So it's opened again, a few times at most.
    private func loaded(_ navigation: WKNavigation?, _ how: String) {
        note("\(how), ready: \(ready), current: \(navigation === current)")
        guard navigation === current, !ready, tries < 3 else { return }
        tries += 1
        open(address)
    }

    /// For simulator.sh: what happened, in the order it happened
    private func note(_ text: String) {
        #if DEBUG
        print("APP \(Date().timeIntervalSince1970) \(text)"); fflush(stdout)
        #endif
    }

    private func script(_ name: String) -> String {
        guard let file = Bundle.main.url(forResource: name, withExtension: "js"), let text = try? String(contentsOf: file, encoding: .utf8) else { fatalError("\(name).js is missing") }
        return text
    }

    /// A share link (https://site/f/CODE/river), a group flight (/g/CODE/river) or a daily link (/?daily), tapped somewhere else on the phone.
    /// sendit://open/f/CODE works too. Anything else just opens the app, so a link can never sign someone in.
    func openLink(_ url: URL) {
        guard Self.linkHosts.contains(url.host ?? "") || (url.scheme == Self.scheme && url.host == "open") else { return }
        if url.path.range(of: "^/[fg]/[a-z0-9]{10,12}(/[a-z0-9-]{1,40})?/?$", options: .regularExpression) != nil {
            open(Self.site.appending(path: String(url.path.dropFirst())))
        } else if url.query() == "daily" {
            open(URL(string: "?daily", relativeTo: Self.site)!.absoluteURL)
        }
    }

    // MARK: What the page asks for

    fileprivate func hear(_ message: [String: Any]) {
        switch message["what"] as? String {
        case "ready":
            ready = true
            tries = 0
            note("ready")
            UIView.animate(withDuration: 0.3) { self.cover.alpha = 0 }
            #if DEBUG
            check()
            #endif
        #if DEBUG
        case "wrong":
            note("PAGE ERROR \(message["text"] as? String ?? "")")
        #endif
        case "feel":
            haptics.play(message["kind"] as? String ?? "")
        case "awake":
            UIApplication.shared.isIdleTimerDisabled = message["on"] as? Bool ?? false
        case "keep":
            if let saved = message["saved"] as? [String: String] { Saved.write(saved) }
        case "apple":
            let request = ASAuthorizationAppleIDProvider().createRequest()
            request.requestedScopes = [.email]
            request.nonce = message["nonce"] as? String
            let control = ASAuthorizationController(authorizationRequests: [request])
            control.delegate = self
            control.presentationContextProvider = self
            control.performRequests()
        default:
            break
        }
    }

    #if DEBUG
    /// simulator.sh starts the app with -check and a script. What the script returns goes in Documents/check.json.
    private func check() {
        guard let text = UserDefaults.standard.string(forKey: "check"), let code = Data(base64Encoded: text).flatMap({ String(data: $0, encoding: .utf8) }) else { return }
        web.callAsyncJavaScript(code, arguments: [:], in: nil, in: .page) { result in
            let answer: String
            switch result {
            case .success(let value): answer = value as? String ?? ""
            case .failure(let error): answer = "failed: \(error)"
            }
            if !answer.isEmpty { try? answer.write(to: .documentsDirectory.appending(path: "check.json"), atomically: true, encoding: .utf8) }
        }
    }
    #endif

    // MARK: Google

    /// Google refuses to sign anyone in inside an app's own web page, so it happens in the phone's sign-in window.
    private func google(_ url: URL) {
        guard var parts = URLComponents(url: url, resolvingAgainstBaseURL: false) else { return }
        parts.queryItems = parts.queryItems?.map { $0.name == "redirect_to" ? URLQueryItem(name: $0.name, value: Self.signedIn) : $0 }
        guard let address = parts.url else { return }
        let session = ASWebAuthenticationSession(url: address, callbackURLScheme: Self.scheme) { [weak self] back, _ in
            Task { @MainActor in
                guard let self else { return }
                self.signIn = nil
                // The page swaps ?code= for a session itself, as it does on the website. Closing the window changes nothing.
                guard let back, let query = URLComponents(url: back, resolvingAgainstBaseURL: false)?.percentEncodedQuery else { return }
                var home = URLComponents(url: Self.site, resolvingAgainstBaseURL: false)!
                home.percentEncodedQuery = query
                self.open(home.url!)
            }
        }
        session.presentationContextProvider = self
        signIn = session
        session.start()
    }

    private func show(_ url: URL) {
        if url.scheme == "mailto" { return UIApplication.shared.open(url) }
        guard url.scheme == "https" || url.scheme == "http", let top = view.window?.rootViewController else { return }
        (top.presentedViewController ?? top).present(SFSafariViewController(url: url), animated: true)
    }
}

/// Keeps the page from holding on to the game forever
private final class Ear: NSObject, WKScriptMessageHandler {
    weak var game: Game?
    init(_ game: Game) { self.game = game }
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let body = message.body as? [String: Any] else { return }
        game?.hear(body)
    }
}

// MARK: - Where the page may go

extension Game: WKNavigationDelegate, WKUIDelegate {
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { return decisionHandler(.cancel) }
        if action.shouldPerformDownload { return decisionHandler(.download) }
        guard let frame = action.targetFrame else { return decisionHandler(.allow) }    // a new window: see createWebViewWith
        if !frame.isMainFrame || url.scheme == "about" { return decisionHandler(.allow) }
        if url.host == Self.site.host {
            if opening { opening = false; return decisionHandler(.allow) }
            // Only the part after # changed: the page is still the same one
            if action.navigationType != .reload, let now = webView.url, url.fragment != nil, now.path == url.path, now.query == url.query { return decisionHandler(.allow) }
            decisionHandler(.cancel)
            // A reload, for one. Opened a moment later, so that canceling this one can't cut off the new one.
            DispatchQueue.main.async { self.open(url) }
            return
        }
        decisionHandler(.cancel)
        if url.path == "/auth/v1/authorize" { google(url) } else { show(url) }
    }

    func webView(_ webView: WKWebView, didCommit navigation: WKNavigation!) {
        opening = false
        #if DEBUG
        if tries == 0, UserDefaults.standard.bool(forKey: "cut") { note("cut off"); webView.stopLoading() }     // simulator.sh: does it open again?
        #endif
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) { loaded(navigation, "finished") }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { loaded(navigation, "failed: \(error.localizedDescription)") }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { loaded(navigation, "didn't start: \(error.localizedDescription)") }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = action.request.url { show(url) }
        return nil
    }

    /// iOS ends a page that uses too much memory while the app is in the background
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        cover.alpha = 1
        note("iOS ended the page")
        open(Self.site)
    }

    /// Only the game runs here, and players have already chosen to fly by tilt
    func webView(_ webView: WKWebView, requestDeviceOrientationAndMotionPermissionFor origin: WKSecurityOrigin, initiatedByFrame frame: WKFrameInfo, decisionHandler: @escaping @MainActor (WKPermissionDecision) -> Void) {
        decisionHandler(origin.host == Self.site.host ? .grant : .deny)
    }
}

// MARK: - Saving pictures and clips

extension Game: WKDownloadDelegate {
    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate = self }

    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String, completionHandler: @escaping @MainActor (URL?) -> Void) {
        let folder = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        let file = folder.appending(path: suggestedFilename)
        downloads[ObjectIdentifier(download)] = file
        completionHandler(file)
    }

    func downloadDidFinish(_ download: WKDownload) {
        guard let file = downloads.removeValue(forKey: ObjectIdentifier(download)) else { return }
        let video = file.pathExtension.lowercased() == "mp4"
        PHPhotoLibrary.requestAuthorization(for: .addOnly) { answer in
            guard answer == .authorized || answer == .limited else {
                Task { @MainActor in self.offer(file) }
                return
            }
            PHPhotoLibrary.shared().performChanges({
                PHAssetCreationRequest.forAsset().addResource(with: video ? .video : .photo, fileURL: file, options: nil)
            }) { done, _ in
                Task { @MainActor in if done { try? FileManager.default.removeItem(at: file.deletingLastPathComponent()) } else { self.offer(file) } }
            }
        }
    }

    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) { downloads.removeValue(forKey: ObjectIdentifier(download)) }

    /// Without the photo library, the share sheet still has "Save to Files"
    private func offer(_ file: URL) {
        guard let top = view.window?.rootViewController else { return }
        let sheet = UIActivityViewController(activityItems: [file], applicationActivities: nil)
        sheet.popoverPresentationController?.sourceView = view
        (top.presentedViewController ?? top).present(sheet, animated: true)
    }
}

// MARK: - Sign in with Apple

extension Game: ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding, ASWebAuthenticationPresentationContextProviding {
    func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        let who = authorization.credential as? ASAuthorizationAppleIDCredential, text = { (data: Data?) in data.flatMap { String(data: $0, encoding: .utf8) } }
        answer(text(who?.identityToken) ?? "failed", code: text(who?.authorizationCode))
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        answer((error as? ASAuthorizationError)?.code == .canceled ? nil : "failed")
    }

    /// The code works once, for five minutes. The server needs it, soon after signing in, to cancel the sign-in when a player deletes their account.
    private func answer(_ token: String?, code: String? = nil) {
        web.callAsyncJavaScript("APP.appleAnswer(token, code)", arguments: ["token": token ?? NSNull(), "code": code ?? NSNull()], in: nil, in: .page)
    }

    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor { view.window ?? ASPresentationAnchor() }
    func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor { view.window ?? ASPresentationAnchor() }
}

// MARK: - A copy of the player's progress

/// iOS may clear a page's storage when the phone is full. This file is the app's own, and goes along in the phone's backup.
enum Saved {
    private static let file = URL.applicationSupportDirectory.appending(path: "progress.json")
    static func read() -> [String: String] { (try? JSONDecoder().decode([String: String].self, from: Data(contentsOf: file))) ?? [:] }
    static func write(_ saved: [String: String]) {
        guard !saved.isEmpty, let data = try? JSONEncoder().encode(saved) else { return }
        try? FileManager.default.createDirectory(at: .applicationSupportDirectory, withIntermediateDirectories: true)
        try? data.write(to: file, options: .atomic)
    }
}
