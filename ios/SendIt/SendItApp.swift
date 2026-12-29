import SwiftUI

@main
struct SendItApp: App {
    @StateObject private var game = Game()

    var body: some Scene {
        WindowGroup {
            GameView(game: game)
                .ignoresSafeArea()
                .background(Color("Launch"))
                .statusBarHidden()
                .persistentSystemOverlays(.hidden)
                // Thumbs work close to the edges, so the first swipe there belongs to the game
                .defersSystemGestures(on: .all)
                .onOpenURL { game.openLink($0) }
        }
    }
}

struct GameView: UIViewRepresentable {
    let game: Game
    func makeUIView(context: Context) -> UIView { game.view }
    func updateUIView(_ view: UIView, context: Context) {}
}
