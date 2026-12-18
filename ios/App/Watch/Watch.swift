import SwiftUI

struct Reading: Decodable {
    let month, day, percent: Int
    let phase: Double
    let elements, events, early: [String]
    let mansion: String
    let intercalaryMonth, repeatedDay: Bool
}

struct Almanac: Decodable {
    let days: [String:Reading]
    let labels: [String:[String:String]]
    static let shared: Almanac? = {
        guard let file = Bundle.main.url(forResource: "Almanac", withExtension: "json"),
              let data = try? Data(contentsOf: file) else { return nil }
        return try? JSONDecoder().decode(Almanac.self, from: data)
    }()
}

struct Moon: View {
    let phase: Double
    var body: some View {
        Canvas { context, size in
            let angle = phase * .pi / 180
            let cell = size.width / 32
            for i in 0..<32 {
                for j in 0..<32 {
                    let x = (Double(i) - 15.5) / 16
                    let y = (Double(j) - 15.5) / 16
                    let z2 = 1 - x*x - y*y
                    if z2 < 0 { continue }
                    let lit = x*sin(angle) > sqrt(z2)*cos(angle)
                    let rect = CGRect(x: CGFloat(i)*cell, y: CGFloat(j)*cell, width: cell+0.2, height: cell+0.2)
                    context.fill(Path(rect), with: .color(lit ? .white : Color(red:0.15,green:0.15,blue:0.42)))
                }
            }
        }.frame(width:48,height:48).accessibilityHidden(true)
    }
}

@main struct VajrakulaWatch: App {
    var body: some Scene {
        WindowGroup {
            TimelineView(.periodic(from: .now, by: 60)) { tick in
                CalendarFace(now: tick.date)
            }
        }
    }
}

struct CalendarFace: View {
    let now: Date
    @State private var chosen: Date?
    @AppStorage("language") private var language = ""
    private let languages = ["en","es","pt","fr","hi","zh"]
    private let names = ["English","Castellano","Português","Français","हिन्दी","中文"]
    private var lang: String {
        if languages.contains(language) { return language }
        return Locale.preferredLanguages.map { String($0.prefix(2)) }.first(where:languages.contains) ?? "en"
    }
    private var calendar: Calendar { Calendar(identifier:.gregorian) }
    private func key(_ date: Date) -> String {
        let c = calendar.dateComponents([.year,.month,.day], from: date)
        return String(format:"%04d-%02d-%02d",c.year!,c.month!,c.day!)
    }
    private func tr(_ key: String) -> String { Almanac.shared?.labels[lang]?[key] ?? key }
    private func move(_ date: Date, _ delta: Int) {
        chosen = calendar.date(byAdding:.day,value:delta,to:date)
    }
    var body: some View {
        let date = chosen ?? now
        let id = key(date)
        ScrollView {
            VStack(spacing:8) {
                Text("✦ VAJRAKULA ✦").font(.caption2.monospaced().bold()).foregroundStyle(.yellow)
                Text(verbatim: date.formatted(.dateTime.day().month(.abbreviated).year().locale(Locale(identifier:lang)))).bold()
                if let r = Almanac.shared?.days[id] {
                    HStack {
                        Moon(phase:r.phase)
                        VStack(alignment:.leading) {
                            Text("\(r.percent)%").font(.title3.monospacedDigit())
                            Text("Bodhgaya").font(.caption2)
                            Text("00:00 IST").font(.caption2).foregroundStyle(.cyan)
                        }
                    }
                    HStack {
                        ForEach(0..<2,id:\.self) { i in
                            let e = r.elements[i]
                            let colors: [String:Color] = ["earth":.yellow,"fire":.red,"water":.cyan,"wind":.green]
                            let glyph = ["earth":"□","fire":"△","water":"≋","wind":"◇"][e] ?? ""
                            Text(glyph+" "+tr(e)).bold().foregroundStyle(colors[e] ?? .white)
                                .accessibilityLabel(tr(i == 0 ? "weekdayElement":"mansionElement")+" "+tr(e))
                        }
                    }.font(.footnote)
                    controls(date,id)
                    Text(tr("lunar")).foregroundStyle(.cyan)
                    Text(tr("month")+" \(r.month) · "+tr("day")+" \(r.day)")
                    if r.intercalaryMonth { Text(tr("leap")) }
                    if r.repeatedDay { Text(tr("repeated")) }
                    Text(tr("mansion")).foregroundStyle(.cyan)
                    Text(r.mansion)
                    Divider()
                    if r.events.isEmpty { Text(tr("noObservances")).foregroundStyle(.secondary) }
                    ForEach(r.events,id:\.self) { event in
                        Text(tr(event)).bold().foregroundStyle(.yellow)
                        if r.early.contains(event) { Text(tr("early")) }
                    }
                } else {
                    Text("2026 – 2027")
                    Button("01 · 2027") { chosen = calendar.date(from:DateComponents(year:2027,month:1,day:1)) }
                }
                Button((language.isEmpty ? "◎ " : "") + names[languages.firstIndex(of:lang) ?? 0]) {
                    let options = [""] + languages
                    language = options[((options.firstIndex(of:language) ?? 0)+1)%options.count]
                }
                Text("zangli.org · CC BY 4.0\nVajrakula · Phugpa\nAstronomy Engine").font(.caption2).foregroundStyle(.secondary)
            }.font(.footnote).multilineTextAlignment(.center)
        }
    }
    func controls(_ date:Date,_ id:String) -> some View {
        HStack {
            Button("‹") { move(date,-1) }.disabled(id=="2026-01-01").accessibilityLabel(tr("previous"))
            Button(tr("today")) { chosen=nil }.font(.caption2).minimumScaleFactor(0.6)
            Button("›") { move(date,1) }.disabled(id=="2027-12-31").accessibilityLabel(tr("next"))
        }.buttonStyle(.bordered)
    }
}
