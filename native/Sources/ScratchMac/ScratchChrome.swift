import AppKit
import ScratchCore
import SwiftUI

struct ScratchControlStyle: ButtonStyle {
    @Environment(\.isEnabled) private var enabled
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .foregroundStyle(ScratchTokens.inkSoft.color)
            .padding(6)
            .background(configuration.isPressed ? ScratchTokens.rule.color : .clear, in: RoundedRectangle(cornerRadius: 6))
            .opacity(enabled ? 1 : 0.35)
            .contentShape(Rectangle())
    }
}

struct ScratchHeader: View {
    @ObservedObject var model: ScratchModel
    @ObservedObject var preferences: EditorPreferences
    @Binding var sidebarVisible: Bool
    var body: some View {
        HStack(spacing: 20) {
            HStack(spacing: 8) {
                Button { sidebarVisible.toggle() } label: { Image(systemName: "sidebar.left") }
                    .help(sidebarVisible ? "Hide sidebar" : "Show sidebar")
                    .accessibilityLabel(sidebarVisible ? "Hide sidebar" : "Show sidebar")
                Button(action: model.goBack) { Image(systemName: "chevron.left") }.disabled(!model.canGoBack).accessibilityLabel("Back")
                Button(action: model.goForward) { Image(systemName: "chevron.right") }.disabled(!model.canGoForward).accessibilityLabel("Forward")
                Text(model.libraryCategory?.rawValue ?? model.selectedNote?.title ?? "Scratch").font(.system(size: 16, weight: .semibold)).lineLimit(1)
                Menu {
                    if let note = model.selectedNote { NoteActions(model: model, note: note) }
                } label: { Image(systemName: "ellipsis") }
                .menuStyle(.borderlessButton).menuIndicator(.hidden).fixedSize().disabled(model.selectedNote == nil)
                .accessibilityLabel("Scratch actions")
            }.frame(maxWidth: .infinity, alignment: .leading)
            HStack(spacing: 2) {
                modeButton("Text", preview: false)
                modeButton("Preview", preview: true)
            }
            .padding(3)
            .background(Color(nsColor: preferences.personality.ground), in: RoundedRectangle(cornerRadius: 9))
            .overlay { RoundedRectangle(cornerRadius: 9).stroke(ScratchTokens.ruleStrong.color, lineWidth: 0.5) }
            HStack(spacing: 12) {
                Button(action: model.toggleQuickOpen) {
                    HStack {
                        Image(systemName: "magnifyingglass")
                        Text("Quick Open").font(.system(size: 13))
                        Spacer()
                        Text("⌘K").font(.system(size: 11)).padding(.horizontal, 5).padding(.vertical, 2)
                            .background(Color(nsColor: preferences.personality.track), in: RoundedRectangle(cornerRadius: 4))
                    }
                    .foregroundStyle(ScratchTokens.label.color)
                    .padding(.horizontal, 12).frame(width: 220, height: 30)
                    .background(Color(nsColor: preferences.personality.sidebar), in: RoundedRectangle(cornerRadius: 6))
                    .overlay { RoundedRectangle(cornerRadius: 6).stroke(ScratchTokens.ruleStrong.color, lineWidth: 0.5) }
                }.buttonStyle(.plain).disabled(!model.isReady || model.isBusy)
                SettingsLink { Image(systemName: "gearshape") }.accessibilityLabel("Settings")
            }.frame(maxWidth: .infinity, alignment: .trailing)
        }
        .buttonStyle(ScratchControlStyle())
        .font(.system(size: 16))
        .padding(.horizontal, 24).frame(height: 60)
        .background(Color(nsColor: preferences.personality.toolbar))
    }
    private func modeButton(_ title: String, preview: Bool) -> some View {
        Button { if model.isPreviewing != preview { model.togglePreview() } } label: {
            Text(title).font(.system(size: 13, weight: model.isPreviewing == preview ? .semibold : .regular))
                .frame(width: 72, height: 28)
                .foregroundStyle(model.isPreviewing == preview ? ScratchTokens.ink.color : ScratchTokens.label.color)
                .background(model.isPreviewing == preview ? Color(nsColor: preferences.personality.track) : .clear,
                            in: RoundedRectangle(cornerRadius: 6))
                .contentShape(RoundedRectangle(cornerRadius: 6))
        }.buttonStyle(.plain).disabled(model.selectedNote == nil)
        .accessibilityAddTraits(model.isPreviewing == preview ? .isSelected : [])
    }
}

struct ScratchSidebar: View {
    @ObservedObject var model: ScratchModel
    @ObservedObject var preferences: EditorPreferences
    var body: some View {
        VStack(spacing: 0) {
            Button(action: model.create) {
                Label("New Scratch", systemImage: "square.and.pencil")
                    .font(.system(size: 13, weight: .semibold)).frame(maxWidth: .infinity).frame(height: 34)
                    .background(Color(nsColor: preferences.personality.track), in: RoundedRectangle(cornerRadius: 6))
                    .overlay { RoundedRectangle(cornerRadius: 6).stroke(ScratchTokens.ruleStrong.color, lineWidth: 0.5) }
            }.buttonStyle(.plain).disabled(!model.isReady || model.isBusy).padding(.horizontal, 16).padding(.top, 12)
            TimelineView(.periodic(from: .now, by: 60)) { context in
                ScrollView {
                    LazyVStack(spacing: 0) {
                        ForEach([NoteCategory.today, .yesterday, .past7, .shelf]) { category in
                            sidebarSection(category, now: context.date)
                        }
                        rule.padding(.top, 12)
                        VStack(spacing: 0) {
                            Text("Library").font(.system(size: 11, weight: .semibold))
                                .foregroundStyle(ScratchTokens.inkSoft.color).frame(maxWidth: .infinity, alignment: .leading)
                                .padding(.horizontal, 8).padding(.bottom, 12)
                            ForEach([NoteCategory.archive, .forgotten, .trash]) { category in
                                let notes = matching(category, now: context.date)
                                Button { model.showLibrary(category) } label: {
                                    HStack { Text(category.rawValue); Spacer(); Text("\(notes.count)").foregroundStyle(ScratchTokens.label.color) }
                                        .font(.system(size: 13)).padding(.horizontal, 8).frame(height: 32)
                                        .background(model.libraryCategory == category ? preferences.personality.selection.color : .clear,
                                                    in: RoundedRectangle(cornerRadius: 6))
                                }.buttonStyle(.plain).accessibilityLabel("\(category.rawValue), \(notes.count) scratches")
                            }
                        }.padding(.horizontal, 16).padding(.top, 20)
                    }.padding(.top, 8).padding(.bottom, 24)
                }
            }
            if model.missingNoteCount > 0 {
                Text("\(model.missingNoteCount) note files are missing.").font(.caption).foregroundStyle(ScratchTokens.label.color).padding(12)
            }
        }.background(Color(nsColor: preferences.personality.sidebar))
    }
    private var rule: some View { Rectangle().fill(ScratchTokens.rule.color).frame(height: 0.5) }
    private func matching(_ category: NoteCategory, now: Date) -> [Note] {
        let collection: NoteCollection = category == .trash ? .trash : category == .shelf ? .shelf : .scratches
        return NoteGrouping.groups(model.notes, collection: collection, now: now).first { $0.category == category }?.notes ?? []
    }
    private func sidebarSection(_ category: NoteCategory, now: Date) -> some View {
        let notes = matching(category, now: now)
        let shown = category == .shelf ? Array(notes.prefix(4)) : notes
        return VStack(spacing: 0) {
            if category != .today { rule.padding(.bottom, notes.isEmpty ? 8 : 20) }
            VStack(spacing: 0) {
                Button { model.showLibrary(category) } label: {
                HStack {
                    Text(category.rawValue).font(.system(size: 11, weight: .semibold)).foregroundStyle(ScratchTokens.inkSoft.color)
                    Spacer()
                    Text("\(notes.count)").font(.system(size: 11)).foregroundStyle(ScratchTokens.label.color)
                        .padding(.horizontal, 5).frame(minWidth: 20, minHeight: 18)
                        .background(Color(nsColor: preferences.personality.track), in: Capsule())
                }.padding(.horizontal, 8).frame(height: 20).padding(.bottom, notes.isEmpty ? 0 : 8)
                }.buttonStyle(.plain).accessibilityLabel("\(category.rawValue), \(notes.count) scratches")
                ForEach(shown) { note in noteRow(note) }
                if shown.count < notes.count {
                    Button("Show all…") { model.showLibrary(.shelf) }
                        .font(.system(size: 12)).foregroundStyle(ScratchTokens.label.color)
                        .buttonStyle(.plain).frame(maxWidth: .infinity, alignment: .leading).padding(.leading, 84).padding(.vertical, 8)
                }
            }.padding(.horizontal, 16)
        }.padding(.top, category == .today ? 12 : 8).padding(.bottom, notes.isEmpty ? 8 : 16)
    }
    private func sidebarDate(_ note: Note) -> String {
        let date = Date(timeIntervalSince1970: note.timestamp / 1000)
        let today = Calendar.current.startOfDay(for: Date())
        let yesterday = Calendar.current.date(byAdding: .day, value: -1, to: today)!
        let week = Calendar.current.date(byAdding: .day, value: -6, to: today)!
        if date >= yesterday { return date.formatted(.dateTime.hour().minute()) }
        if date >= week { return date.formatted(.dateTime.weekday(.abbreviated)) }
        return date.formatted(.dateTime.month(.abbreviated).day())
    }
    private func noteRow(_ note: Note) -> some View {
        Button { model.selectSidebarNote(note) } label: {
            HStack(spacing: 8) {
                Text(sidebarDate(note))
                    .font(.system(size: 11)).foregroundStyle(ScratchTokens.label.color).frame(width: 68, alignment: .leading)
                Text(note.title).font(.system(size: 13, weight: model.selection == note.id ? .semibold : .regular)).lineLimit(1)
                Spacer(minLength: 0)
            }.padding(.horizontal, 8).frame(height: 32)
                .background(model.selection == note.id ? preferences.personality.selection.color : .clear,
                            in: RoundedRectangle(cornerRadius: 6))
                .contentShape(Rectangle())
        }.buttonStyle(.plain).accessibilityLabel(note.title)
        .accessibilityAddTraits(model.selection == note.id ? .isSelected : [])
        .contextMenu { NoteActions(model: model, note: note) }
    }
}

struct ScratchMetadata: View {
    @ObservedObject var model: ScratchModel
    @ObservedObject var preferences: EditorPreferences
    let note: Note
    var body: some View {
        HStack {
            Text("\(Date(timeIntervalSince1970: note.timestamp / 1000).formatted(date: .abbreviated, time: .shortened)) · ~\(note.content.split(whereSeparator: \.isWhitespace).count) words")
                .font(.system(size: 12)).foregroundStyle(ScratchTokens.label.color).lineLimit(1)
            Spacer()
            Button {
                NSPasteboard.general.clearContents()
                NSPasteboard.general.setString(note.content, forType: .string)
            } label: { Image(systemName: "doc.on.doc") }.accessibilityLabel("Copy scratch")
            if !model.isPreviewing {
                Button { preferences.spellChecking.toggle() } label: {
                    HStack(spacing: 4) {
                        Text("ABC")
                            .font(.system(size: 11, weight: .semibold))
                            .underline(preferences.spellChecking)
                            .foregroundStyle(preferences.spellChecking ? ScratchTokens.ink.color : ScratchTokens.label.color)
                        Text("⌥⌘;")
                            .font(.system(size: 11, weight: .medium))
                            .foregroundStyle(ScratchTokens.label.color)
                    }
                    .padding(.horizontal, 8).frame(height: 22)
                    .background(Color(nsColor: preferences.spellChecking ? preferences.personality.sidebar : preferences.personality.track),
                                in: RoundedRectangle(cornerRadius: 5))
                    .overlay { RoundedRectangle(cornerRadius: 5).stroke(ScratchTokens.ruleStrong.color, lineWidth: 0.5) }
                }.buttonStyle(.plain)
                .help("Check Spelling While Typing (⌥⌘;)")
                .accessibilityLabel("Spell check")
                .accessibilityValue(preferences.spellChecking ? "On" : "Off")
            }
            Menu { EditorOptions(preferences: preferences) } label: { Text(preferences.font.rawValue).font(.system(size: 11)) }
                .menuStyle(.borderlessButton).fixedSize().accessibilityLabel("Editor Options")
        }.buttonStyle(ScratchControlStyle())
        .padding(.horizontal, 48).padding(.bottom, 8).frame(height: 52, alignment: .bottom)
    }
}

struct ScratchStatus: View {
    @ObservedObject var model: ScratchModel
    let text: String
    var body: some View {
        VStack(spacing: 0) {
            Rectangle().fill(ScratchTokens.rule.color).frame(height: 0.5)
            HStack {
                Text("Ln \(text.components(separatedBy: "\n").count), Col \((text.components(separatedBy: "\n").last?.count ?? 0) + 1) · Plain Text · LF · UTF-8")
                Spacer()
                Text(model.status == "Saved" ? "No Changes" : model.status)
            }.font(.system(size: 11)).foregroundStyle(ScratchTokens.label.color).padding(.horizontal, 48).frame(height: 32)
        }
    }
}
