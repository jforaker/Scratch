import ScratchCore
import SwiftUI

struct ScratchLibrary: View {
    @ObservedObject var model: ScratchModel
    @ObservedObject var preferences: EditorPreferences
    let category: NoteCategory
    @State private var search = ""
    var body: some View {
        TimelineView(.periodic(from: .now, by: 60)) { context in
            let notes = model.notes.filter { NoteGrouping.category($0, now: context.date) == category }
                .sorted { $0.timestamp > $1.timestamp }
            VStack(spacing: 0) {
                ScrollView {
                    VStack(alignment: .leading, spacing: 0) {
                        Text(category.rawValue).font(.system(size: 28, weight: .bold))
                        Text("\(notes.count) \(notes.count == 1 ? "scratch" : "scratches") · \(category == .trash ? "Restore a thought you still need." : "Pick up where you left off.")")
                            .font(.system(size: 15)).foregroundStyle(ScratchTokens.label.color).padding(.top, 2)
                        HStack {
                            Image(systemName: "magnifyingglass")
                            TextField("Filter \(category.rawValue.lowercased())", text: $search).textFieldStyle(.plain)
                        }.font(.system(size: 13)).padding(10)
                            .background(Color(nsColor: preferences.personality.toolbar), in: RoundedRectangle(cornerRadius: 6))
                            .overlay { RoundedRectangle(cornerRadius: 6).stroke(ScratchTokens.rule.color, lineWidth: 0.5) }
                            .padding(.vertical, 24)
                        LazyVStack(spacing: 0) {
                            ForEach(notes.filter { search.isEmpty || $0.content.localizedCaseInsensitiveContains(search) }) { note in
                                HStack {
                                    Button { model.selectSidebarNote(note) } label: {
                                        VStack(alignment: .leading, spacing: 6) {
                                            Text(note.title).font(.system(size: 15, weight: .semibold)).lineLimit(1)
                                            Text(note.snippet).font(.system(size: 13)).foregroundStyle(ScratchTokens.label.color).lineLimit(2)
                                        }.frame(maxWidth: .infinity, alignment: .leading).padding(.vertical, 16).contentShape(Rectangle())
                                    }.buttonStyle(.plain)
                                    Menu { NoteActions(model: model, note: note) } label: { Image(systemName: "ellipsis") }
                                        .menuStyle(.borderlessButton).fixedSize().accessibilityLabel("Actions for \(note.title)")
                                }.contextMenu { NoteActions(model: model, note: note) }
                                Rectangle().fill(ScratchTokens.rule.color).frame(height: 0.5)
                            }
                        }
                        if notes.isEmpty { Text("No scratches here yet.").foregroundStyle(ScratchTokens.label.color).padding(.vertical, 24) }
                        Button("Back to scratch", action: model.returnFromLibrary).buttonStyle(ScratchControlStyle()).keyboardShortcut(.cancelAction).padding(.top, 24)
                    }.frame(maxWidth: 744, alignment: .leading).padding(.horizontal, 48).padding(.top, 44).padding(.bottom, 60)
                        .frame(maxWidth: .infinity, alignment: .leading)
                }
                HStack { Text(category.rawValue); Spacer(); Text("Press Esc to return") }
                    .font(.system(size: 11)).foregroundStyle(ScratchTokens.label.color)
                    .padding(.horizontal, 48).frame(height: 32)
            }.onExitCommand(perform: model.returnFromLibrary)
        }.id(category)
    }
}
