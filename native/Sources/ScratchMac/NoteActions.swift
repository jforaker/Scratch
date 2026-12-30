import ScratchCore
import SwiftUI

struct NoteActions: View {
    @ObservedObject var model: ScratchModel
    let note: Note

    var body: some View {
        Group {
            if note.metadata.trashedAt != nil {
                Button("Restore Scratch") { model.organizeNote(note.id, action: .restore) }
            } else {
                Button(note.metadata.shelvedAt == nil ? "Move to Shelf" : "Remove from Shelf") {
                    model.organizeNote(note.id, action: note.metadata.shelvedAt == nil ? .shelve : .unshelve)
                }
                Divider()
                Button("Move to Trash") { model.organizeNote(note.id, action: .trash) }
            }
        }
        .disabled(!model.canOrganize)
    }
}
