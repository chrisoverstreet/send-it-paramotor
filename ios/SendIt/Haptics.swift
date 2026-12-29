import UIKit

/// What each moment feels like. The page says which one it is (web/after.js).
@MainActor
final class Haptics {
    private let light = UIImpactFeedbackGenerator(style: .light)
    private let medium = UIImpactFeedbackGenerator(style: .medium)
    private let heavy = UIImpactFeedbackGenerator(style: .heavy)
    private let rigid = UIImpactFeedbackGenerator(style: .rigid)
    private let notice = UINotificationFeedbackGenerator()

    func play(_ kind: String) {
        switch kind {
        case "gem": light.impactOccurred(intensity: 0.6); light.prepare()
        case "pink": medium.impactOccurred(intensity: 0.8); medium.prepare()
        case "trick": rigid.impactOccurred()
        case "thud": heavy.impactOccurred(intensity: 0.8)
        case "good": notice.notificationOccurred(.success)
        case "warn": notice.notificationOccurred(.warning)
        case "shudder": burst(rigid, times: 6, every: 0.08, from: 0.4, to: 0.9)
        case "crash": burst(heavy, times: 4, every: 0.11, from: 1, to: 0.4)
        default: break
        }
    }

    private func burst(_ maker: UIImpactFeedbackGenerator, times: Int, every: Double, from: CGFloat, to: CGFloat) {
        Task {
            for i in 0..<times {
                maker.impactOccurred(intensity: from + (to - from) * CGFloat(i) / CGFloat(times - 1))
                try? await Task.sleep(for: .seconds(every))
            }
        }
    }
}
