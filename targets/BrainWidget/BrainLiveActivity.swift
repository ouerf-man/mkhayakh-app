import ActivityKit
import SwiftUI
import WidgetKit

// مخيّخ in the camera bar (docs/specs/2026-11-27-mood-live-activity-design.md, D-064).
// The app starts this at 80 % of the limit and sends every text in MkBrainState. Dynamic Island on
// iPhone 14 Pro and later; the Lock Screen view (and the start banner) on every other iPhone.
// After 30 min without an update (`staleDate`), the number may be old: it greys out and asks to open.

struct BrainLiveActivity: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: MkBrainAttributes.self) { context in
      LiveLockView(state: context.state, stale: context.isStale)
        .activityBackgroundTint(Palette.cream)
        .activitySystemActionForegroundColor(Palette.blue)
        .widgetURL(URL(string: context.state.url))
    } dynamicIsland: { context in
      let state = context.state
      let stale = context.isStale
      return DynamicIsland {
        DynamicIslandExpandedRegion(.leading) {
          LiveFace(mood: state.mood, size: 52, stale: stale, image: "mood-\(state.mood)")
        }
        DynamicIslandExpandedRegion(.trailing) {
          LiveHp(state: state, stale: stale, size: 30)
        }
        DynamicIslandExpandedRegion(.bottom) {
          LiveDetails(state: state, stale: stale, dark: true)
            .padding(.horizontal, 8) // keep the first and last characters clear of the island's rounded corners
        }
      } compactLeading: {
        LiveFace(mood: state.mood, size: 24, stale: stale)
      } compactTrailing: {
        LiveHp(state: state, stale: stale, size: 15)
      } minimal: {
        LiveFace(mood: state.mood, size: 22, stale: stale)
      }
      .widgetURL(URL(string: state.url))
      .keylineTint(state.over ? Palette.pink : Palette.blueLight)
    }
  }
}

/// The mascot face. Island images are 32 pt (`island-<mood>`), so they never exceed the compact and
/// minimal presentations; bigger faces (Lock Screen, expanded island) use the 72 pt `mood-<mood>`
/// art so they stay sharp. `image` overrides the pick.
struct LiveFace: View {
  let mood: String
  let size: CGFloat
  let stale: Bool
  var image: String? = nil

  var body: some View {
    Image(image ?? (size > 32 ? "mood-\(mood)" : "island-\(mood)"))
      .resizable()
      .scaledToFit()
      .frame(width: size, height: size)
      .saturation(stale ? 0 : 1)
      .opacity(stale ? 0.6 : 1)
      .accessibilityHidden(true)
  }
}

/// «72 HP», left to right in every language; a dash when stale so an old number never looks fresh.
struct LiveHp: View {
  let state: MkBrainState
  let stale: Bool
  let size: CGFloat
  var color: Color = .white
  /// Over the limit: light pink on the black island, deep pink on the light Lock Screen.
  var overColor: Color = Palette.pink

  var body: some View {
    HStack(alignment: .firstTextBaseline, spacing: 2) {
      Text(stale ? "–" : String(state.hp))
        .font(.system(size: size, weight: .heavy, design: .rounded))
        .foregroundColor(stale ? .gray : state.over ? overColor : color)
      Text(state.hpLabel)
        .font(.system(size: size * 0.5, weight: .bold, design: .rounded))
        .foregroundColor(.gray)
    }
    .environment(\.layoutDirection, .leftToRight)
    .accessibilityElement(children: .combine)
  }
}

/// HP bar, the minutes line (or the stale line) and the last update time.
struct LiveDetails: View {
  let state: MkBrainState
  let stale: Bool
  let dark: Bool

  var body: some View {
    VStack(alignment: .leading, spacing: 4) {
      ProgressView(value: Double(stale ? 0 : state.hp), total: 100)
        .tint(state.over ? (dark ? Palette.pink : Palette.pinkDeep) : (dark ? Palette.blueLight : Palette.blue))
      HStack {
        Text(stale ? state.staleLine : state.line)
          .font(.system(size: 14, weight: .semibold))
          .foregroundColor(stale ? .gray : state.over ? (dark ? Palette.pink : Palette.pinkDeep) : (dark ? .white : Palette.ink))
          .lineLimit(1)
          .minimumScaleFactor(0.7)
        Spacer(minLength: 4)
        HStack(spacing: 3) {
          Text(state.updatedLabel)
          // The time stays one left-to-right run («6:32 PM»), even inside an Arabic line.
          Text(state.updatedAt, style: .time)
            .environment(\.layoutDirection, .leftToRight)
        }
        .font(.system(size: 11, weight: .medium))
        .foregroundColor(dark ? .gray : Palette.ink2)
        .lineLimit(1)
      }
    }
    .environment(\.layoutDirection, state.rtl ? .rightToLeft : .leftToRight)
  }
}

/// Lock Screen, notification banner and Apple Watch Smart Stack.
struct LiveLockView: View {
  let state: MkBrainState
  let stale: Bool

  var body: some View {
    HStack(spacing: 12) {
      LiveFace(mood: state.mood, size: 56, stale: stale, image: "mood-\(state.mood)")
      VStack(alignment: .leading, spacing: 6) {
        LiveHp(state: state, stale: stale, size: 28, color: Palette.blue, overColor: Palette.pinkDeep)
        LiveDetails(state: state, stale: stale, dark: false)
      }
    }
    .padding(14)
    .environment(\.layoutDirection, state.rtl ? .rightToLeft : .leftToRight)
  }
}
