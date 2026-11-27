import Foundation

// Camera-bar rules (modules/activity-report/ios/MkLiveLogic.swift, D-064). Run: npm run test:swift
var failed = 0
func check(_ ok: Bool, _ name: String) { print(ok ? "ok   \(name)" : "FAIL \(name)"); if !ok { failed += 1 } }

let rows = (0...24).map { [$0 * 5, max(0, 100 - $0 * 5)] } // 0 min → 100 HP … 120 min → 0 HP
func payload(on: Bool = true, from: Any = 48, limit: Any = 60, day: String = "2026-11-27") -> String {
  let root: [String: Any] = [
    "v": 1, "days": [day: rows], "limit": limit, "rtl": true, "url": "mkhayakh://",
    "text": ["hp": "HP", "left": "باقيلك {n} د", "over": "فات الحدّ", "empty": "حلّ"],
    "live": ["on": on, "from": from, "text": ["stale": "حلّ باش نحدّث", "updated": "تحدّث"]],
  ]
  return String(data: try! JSONSerialization.data(withJSONObject: root), encoding: .utf8)!
}
let now = Date(timeIntervalSince1970: 1_800_000_000)

check(MkLiveLogic.desired(json: payload(), date: "2026-11-27", minutes: 47, now: now) == nil, "under 80 %: no activity")
let at48 = MkLiveLogic.desired(json: payload(), date: "2026-11-27", minutes: 48, now: now)
check(at48?.hp == 55 && at48?.mood == "tired", "at 80 %: HP of the last row at or below (45 min → 55)")
check(at48?.line == "باقيلك 12 د" && at48?.over == false, "minutes-left line")
check(at48?.staleLine == "حلّ باش نحدّث" && at48?.updatedLabel == "تحدّث" && at48?.updatedAt == now, "texts and time")
let over = MkLiveLogic.desired(json: payload(), date: "2026-11-27", minutes: 75, now: now)
check(over?.over == true && over?.line == "فات الحدّ" && over?.mood == "rotting", "over the limit")
check(MkLiveLogic.desired(json: payload(), date: "2026-11-27", minutes: 500, now: now)?.mood == "yogurt", "past the table: last row")
check(MkLiveLogic.desired(json: payload(on: false), date: "2026-11-27", minutes: 70, now: now) == nil, "switch off")
check(MkLiveLogic.desired(json: payload(from: NSNull(), limit: NSNull()), date: "2026-11-27", minutes: 70, now: now) == nil, "no limit")
check(MkLiveLogic.desired(json: payload(), date: "2026-11-28", minutes: 70, now: now) == nil, "no table for that day")
check(MkLiveLogic.desired(json: nil, date: "2026-11-27", minutes: 70, now: now) == nil, "no table at all")
check(MkLiveLogic.desired(json: "{", date: "2026-11-27", minutes: 70, now: now) == nil, "broken JSON")

let a = at48!
var later = a; later.updatedAt = now.addingTimeInterval(5 * 60)
check(!MkLiveLogic.needsUpdate(current: a, next: later), "same picture 5 min later: no update")
later.updatedAt = now.addingTimeInterval(10 * 60)
check(MkLiveLogic.needsUpdate(current: a, next: later), "same picture 10 min later: refresh before it looks stale")
var changed = a; changed.hp = 50; changed.updatedAt = now.addingTimeInterval(60)
check(MkLiveLogic.needsUpdate(current: a, next: changed), "HP changed: update")

var cal = Calendar(identifier: .gregorian); cal.timeZone = TimeZone(identifier: "Africa/Tunis")!
let noon = cal.date(from: DateComponents(year: 2026, month: 11, day: 27, hour: 12))!
check(MkLiveLogic.staleDate(now: noon, calendar: cal) == noon.addingTimeInterval(1800), "stale 30 min after the update")
let lateNight = cal.date(from: DateComponents(year: 2026, month: 11, day: 27, hour: 23, minute: 50))!
let midnight = cal.date(from: DateComponents(year: 2026, month: 11, day: 28))!
check(MkLiveLogic.staleDate(now: lateNight, calendar: cal) == midnight, "never stale after midnight")
check([0, 59, 60, 79, 80, 100].map { MkLiveLogic.mood(hp: $0) } == ["yogurt", "tired", "ok", "ok", "happy", "happy"], "mood bands match the app")

if failed > 0 { print("\(failed) failed"); exit(1) }
print("all passed")
